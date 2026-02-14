// ============================================
// NEARBY.JS - Finds all users within a specified radius
// ============================================
// This file handles GET requests to /api/nearby
// It returns a list of users who are close to the requesting user

// Import the Redis client from Upstash
import { Redis } from '@upstash/redis';

// Create a Redis client instance
// It automatically reads environment variables
const redis = Redis.fromEnv();

// ============================================
// HAVERSINE FORMULA - Calculate distance between two points on Earth
// ============================================
// The Earth is a sphere, so we can't just use simple subtraction
// The Haversine formula accounts for the Earth's curvature
// Returns distance in METERS
function calculateDistance(lat1, lng1, lat2, lng2) {
  // Radius of Earth in meters (approximately 6,371 kilometers)
  const R = 6371000;

  // Convert degrees to radians
  // Radians are another way to measure angles (like degrees)
  // Math functions in JavaScript use radians, not degrees
  // Formula: radians = degrees × (π / 180)
  const toRadians = (degrees) => degrees * (Math.PI / 180);

  // Convert all coordinates to radians
  const φ1 = toRadians(lat1);  // φ (phi) = latitude of point 1
  const φ2 = toRadians(lat2);  // φ (phi) = latitude of point 2
  const Δφ = toRadians(lat2 - lat1);  // Δ (delta) = difference in latitude
  const Δλ = toRadians(lng2 - lng1);  // λ (lambda) = difference in longitude

  // The Haversine formula itself
  // 'a' is the square of half the chord length between the points
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  // 'c' is the angular distance in radians
  // Math.atan2 is the "two-argument arctangent" function
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Distance = radius × angular distance
  const distance = R * c;

  // Round to 2 decimal places for cleaner numbers
  return Math.round(distance * 100) / 100;
}

// Main handler function for GET /api/nearby
export default async function handler(request, response) {

  // -------- STEP 1: Only allow GET requests --------
  // GET because we're ASKING for data (list of nearby users)
  if (request.method !== 'GET') {
    return response.status(405).json({
      error: 'Only GET requests are allowed'
    });
  }

  // -------- STEP 2: Extract query parameters --------
  // Query parameters are in the URL after the '?'
  // Example: /api/nearby?userId=abc&lat=40.7&lng=-74&radius=1000
  // request.query automatically parses these for us
  const { userId, lat, lng, radius } = request.query;

  // -------- STEP 3: Validate parameters --------
  // parseFloat converts strings to decimal numbers
  // "40.7" (string) → 40.7 (number)
  const userLat = parseFloat(lat);
  const userLng = parseFloat(lng);
  const searchRadius = parseFloat(radius) || 1000; // Default: 1000 meters (1km)

  // Check if coordinates are valid numbers
  // isNaN = "is Not a Number" - returns true if the value isn't a valid number
  if (!userId || isNaN(userLat) || isNaN(userLng)) {
    return response.status(400).json({
      error: 'Missing or invalid parameters: userId, lat, lng'
    });
  }

  try {
    // -------- STEP 4: Get all user keys from the database --------
    // redis.keys('user:*') returns all keys that start with "user:"
    // The '*' is a wildcard meaning "anything"
    // Example result: ['user:abc123', 'user:def456', 'user:ghi789']
    const keys = await redis.keys('user:*');

    // If no users are registered yet, return empty array
    if (keys.length === 0) {
      return response.status(200).json({
        nearbyUsers: [],
        totalUsersOnline: 0
      });
    }

    // -------- STEP 5: Fetch all user data --------
    // redis.mget() = "multiple get" - fetches many keys at once
    // This is faster than fetching one by one
    // The '...' (spread operator) expands the array into individual arguments
    const users = await redis.mget(...keys);

    // -------- STEP 6: Filter for nearby users --------
    // We'll loop through all users and keep only those within radius
    const nearbyUsers = [];

    // Loop through each user
    for (const user of users) {
      // Skip if user data is null (expired or deleted)
      // Skip if this is the requesting user themselves
      if (!user || user.id === userId) {
        continue; // 'continue' skips to the next iteration of the loop
      }

      // Calculate distance from requesting user to this user
      const distance = calculateDistance(userLat, userLng, user.lat, user.lng);

      // Check if within the search radius
      if (distance <= searchRadius) {
        // Add to our results array
        // We include the distance so the frontend can display it
        nearbyUsers.push({
          id: user.id,
          lat: user.lat,
          lng: user.lng,
          distance: distance,            // Distance in meters
          lastSeen: user.lastSeen        // When they were last active
        });
      }
    }

    // -------- STEP 7: Sort by distance (closest first) --------
    // The sort() function compares pairs of items
    // If (a.distance - b.distance) is negative, 'a' comes first
    // If positive, 'b' comes first
    nearbyUsers.sort((a, b) => a.distance - b.distance);

    // -------- STEP 8: Return the results --------
    return response.status(200).json({
      nearbyUsers: nearbyUsers,
      totalUsersOnline: users.filter(u => u !== null).length,
      searchRadius: searchRadius
    });

  } catch (error) {
    console.error('Error fetching nearby users:', error);
    return response.status(500).json({
      error: 'Failed to fetch nearby users'
    });
  }
}

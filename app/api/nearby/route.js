// ============================================
// ROUTE.JS - API route for finding nearby users
// ============================================
// This handles GET requests to /api/nearby
// It finds all users within a specified radius of the requesting user

import { NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

// ============================================
// HAVERSINE FORMULA - Calculate distance on Earth's surface
// ============================================
// The Earth is a sphere, so we can't just use simple math
// The Haversine formula accounts for the Earth's curvature
// and gives us accurate distances between two coordinates
//
// Returns distance in METERS
function calculateDistance(lat1, lng1, lat2, lng2) {
  // Earth's radius in meters (approximately 6,371 km)
  const R = 6371000;

  // Helper function: convert degrees to radians
  // JavaScript's Math functions use radians, not degrees
  // Formula: radians = degrees × (π / 180)
  const toRadians = (degrees) => degrees * (Math.PI / 180);

  // Convert all coordinates to radians
  const φ1 = toRadians(lat1);           // φ (phi) = latitude of point 1
  const φ2 = toRadians(lat2);           // latitude of point 2
  const Δφ = toRadians(lat2 - lat1);    // Δ (delta) = difference in latitude
  const Δλ = toRadians(lng2 - lng1);    // λ (lambda) = difference in longitude

  // The Haversine formula
  // 'a' is the square of half the chord length between the points
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  // 'c' is the angular distance in radians
  // Math.atan2 is the "two-argument arctangent" function
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  // Distance = radius × angular distance
  const distance = R * c;

  // Round to 2 decimal places for cleaner output
  return Math.round(distance * 100) / 100;
}

// ============================================
// GET HANDLER - Find users within radius
// ============================================
export async function GET(request) {
  try {
    // -------- STEP 1: Parse query parameters --------
    // In Next.js App Router, we get query params from the URL
    // request.url gives us the full URL string
    // new URL() parses it, and .searchParams gives us the query parameters
    const { searchParams } = new URL(request.url);

    // Get individual parameters
    // .get() returns the value as a string, or null if not present
    const userId = searchParams.get('userId');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const radius = searchParams.get('radius');

    // -------- STEP 2: Validate and convert parameters --------
    // parseFloat converts strings to decimal numbers
    // "40.7" (string) → 40.7 (number)
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    // If radius not provided, default to 1000 meters (1km)
    const searchRadius = parseFloat(radius) || 1000;

    // Check if coordinates are valid numbers
    // isNaN = "is Not a Number" - returns true for invalid numbers
    if (!userId || isNaN(userLat) || isNaN(userLng)) {
      return NextResponse.json(
        { error: 'Missing or invalid parameters: userId, lat, lng' },
        { status: 400 }
      );
    }

    // -------- STEP 3: Get all user keys from Redis --------
    // redis.keys('user:*') returns all keys matching the pattern
    // The '*' is a wildcard meaning "anything"
    // Example result: ['user:abc123', 'user:def456', 'user:ghi789']
    const keys = await redis.keys('user:*');

    // If no users exist, return empty result
    if (keys.length === 0) {
      return NextResponse.json({
        nearbyUsers: [],
        totalUsersOnline: 0,
        searchRadius,
      });
    }

    // -------- STEP 4: Fetch all user data at once --------
    // redis.mget() = "multiple get" - more efficient than individual gets
    // The spread operator (...) expands the array into individual arguments
    // mget('key1', 'key2', 'key3') instead of mget(['key1', 'key2', 'key3'])
    const users = await redis.mget(...keys);

    // -------- STEP 5: Filter users by distance --------
    const nearbyUsers = [];

    // Loop through each user
    for (const user of users) {
      // Skip if user data is null (expired or deleted)
      // Skip if this is the requesting user (don't show yourself)
      if (!user || user.id === userId) {
        continue; // Skip to next iteration
      }

      // Calculate distance from requesting user to this user
      const distance = calculateDistance(userLat, userLng, user.lat, user.lng);

      // Check if within search radius
      if (distance <= searchRadius) {
        nearbyUsers.push({
          id: user.id,
          lat: user.lat,
          lng: user.lng,
          distance: distance,     // Distance in meters
          lastSeen: user.lastSeen, // Timestamp of last activity
        });
      }
    }

    // -------- STEP 6: Sort by distance (closest first) --------
    // Array.sort() with a compare function
    // If result is negative, 'a' comes before 'b'
    // If result is positive, 'b' comes before 'a'
    nearbyUsers.sort((a, b) => a.distance - b.distance);

    // -------- STEP 7: Return results --------
    return NextResponse.json({
      nearbyUsers,
      // Count total users (excluding null/expired entries)
      totalUsersOnline: users.filter((u) => u !== null).length,
      searchRadius,
    });

  } catch (error) {
    console.error('Error fetching nearby users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch nearby users' },
      { status: 500 }
    );
  }
}

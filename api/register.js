// ============================================
// REGISTER.JS - Registers or updates a user's location
// ============================================
// This file handles POST requests to /api/register
// When a user opens the website, their location gets sent here
// and stored in Upstash Redis (a key-value database)

// Import the Redis client from Upstash
// Think of Redis like a giant JavaScript object stored in the cloud
// Example: { "user_abc123": { lat: 40.7, lng: -74.0, ... } }
import { Redis } from '@upstash/redis';

// Create a Redis client instance
// It automatically reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
// from environment variables
const redis = Redis.fromEnv();

// This is the main function that handles incoming requests
// 'request' contains data sent by the browser (like user location)
// 'response' is what we send back to the browser
export default async function handler(request, response) {

  // -------- STEP 1: Only allow POST requests --------
  // POST = sending data TO the server (like submitting a form)
  // GET = asking FOR data from the server
  // We only want to accept POST here because users are SENDING their location
  if (request.method !== 'POST') {
    // 405 = "Method Not Allowed" error code
    return response.status(405).json({
      error: 'Only POST requests are allowed'
    });
  }

  // -------- STEP 2: Extract data from the request --------
  // request.body contains the JSON data sent by the browser
  // We expect: { userId, latitude, longitude }
  // The curly braces {} syntax is called "destructuring"
  // It pulls out specific properties from an object
  const { userId, latitude, longitude } = request.body;

  // -------- STEP 3: Validate the data --------
  // Make sure all required fields are present
  // If any field is missing, send back an error
  if (!userId || latitude === undefined || longitude === undefined) {
    // 400 = "Bad Request" - the client sent invalid data
    return response.status(400).json({
      error: 'Missing required fields: userId, latitude, longitude'
    });
  }

  // -------- STEP 4: Create the user data object --------
  // We'll store this object in the database
  // Date.now() gives us the current time in milliseconds since 1970
  // We use this to know when the user was last active
  const userData = {
    id: userId,                    // The user's anonymous ID (e.g., "user_a3f2b1")
    lat: latitude,                 // Latitude: north-south position (-90 to 90)
    lng: longitude,                // Longitude: east-west position (-180 to 180)
    lastSeen: Date.now(),          // Timestamp: when this user was last active
  };

  // -------- STEP 5: Store in the database --------
  // 'redis.set()' saves data with a key-value pair
  // Key: "user:{userId}" (e.g., "user:user_a3f2b1")
  // Value: the userData object (automatically serialized to JSON)
  //
  // The 'ex' option sets an expiration time in seconds
  // 300 seconds = 5 minutes
  // After 5 minutes of no updates, this user data auto-deletes
  // This prevents "ghost" users who left the site from showing up
  try {
    await redis.set(`user:${userId}`, userData, { ex: 300 });

    // -------- STEP 6: Send success response --------
    // 200 = "OK" - everything worked
    return response.status(200).json({
      success: true,
      message: 'Location registered successfully',
      user: userData
    });

  } catch (error) {
    // -------- ERROR HANDLING --------
    // If something goes wrong with the database, catch the error
    // console.error logs the error for debugging (visible in Vercel logs)
    console.error('Error saving to Redis:', error);

    // 500 = "Internal Server Error" - something broke on our end
    return response.status(500).json({
      error: 'Failed to save location'
    });
  }
}

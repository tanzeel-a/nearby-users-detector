// ============================================
// ROUTE.JS - API route for registering user location
// ============================================
// In Next.js App Router, API routes are defined in route.js files
// The folder path becomes the URL: app/api/register/route.js → /api/register
//
// We export functions named after HTTP methods:
// - export async function GET() → handles GET requests
// - export async function POST() → handles POST requests
// - etc.

// Import Next.js response helper
// NextResponse is Next.js's way of creating HTTP responses
import { NextResponse } from 'next/server';

// Import the Redis client from Upstash
import { Redis } from '@upstash/redis';

// Create a Redis client instance
// Redis.fromEnv() automatically reads these environment variables:
// - UPSTASH_REDIS_REST_URL
// - UPSTASH_REDIS_REST_TOKEN
const redis = Redis.fromEnv();

// ============================================
// POST HANDLER - Register/update user location
// ============================================
// This function runs when someone makes a POST request to /api/register
export async function POST(request) {
  try {
    // -------- STEP 1: Parse the request body --------
    // request.json() parses the JSON body sent by the client
    // This is an async operation, so we use 'await'
    const body = await request.json();

    // Destructure the expected fields from the body
    const { userId, latitude, longitude } = body;

    // -------- STEP 2: Validate the data --------
    // Make sure all required fields are present
    if (!userId || latitude === undefined || longitude === undefined) {
      // Return a 400 Bad Request response
      // NextResponse.json() creates a JSON response
      // The second argument is an options object with 'status'
      return NextResponse.json(
        { error: 'Missing required fields: userId, latitude, longitude' },
        { status: 400 }
      );
    }

    // -------- STEP 3: Create user data object --------
    const userData = {
      id: userId,           // Anonymous user ID (e.g., "user_a3f2b1")
      lat: latitude,        // Latitude (-90 to 90)
      lng: longitude,       // Longitude (-180 to 180)
      lastSeen: Date.now(), // Current timestamp in milliseconds
    };

    // -------- STEP 4: Store in Redis --------
    // redis.set(key, value, options)
    // - Key: "user:user_abc123"
    // - Value: userData object (automatically serialized to JSON)
    // - { ex: 300 }: Expire after 300 seconds (5 minutes)
    //
    // The expiration ensures "ghost" users who left the site
    // are automatically removed from the database
    await redis.set(`user:${userId}`, userData, { ex: 300 });

    // -------- STEP 5: Return success response --------
    // 200 OK is the default status, but we include it for clarity
    return NextResponse.json({
      success: true,
      message: 'Location registered successfully',
      user: userData,
    });

  } catch (error) {
    // -------- ERROR HANDLING --------
    // Log the error for debugging (visible in Vercel logs)
    console.error('Error saving to Redis:', error);

    // Return a 500 Internal Server Error response
    return NextResponse.json(
      { error: 'Failed to save location' },
      { status: 500 }
    );
  }
}

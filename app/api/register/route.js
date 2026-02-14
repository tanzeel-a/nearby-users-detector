// ============================================
// ROUTE.JS - API route for registering user location
// ============================================
// In Next.js App Router, API routes are defined in route.js files
// The folder path becomes the URL: app/api/register/route.js → /api/register

import { NextResponse } from 'next/server';

// Import our storage abstraction (works with Redis OR in-memory)
import { set } from '../../../lib/storage';

// ============================================
// POST HANDLER - Register/update user location
// ============================================
export async function POST(request) {
  try {
    // -------- STEP 1: Parse the request body --------
    const body = await request.json();
    const { userId, latitude, longitude } = body;

    // -------- STEP 2: Validate the data --------
    if (!userId || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, latitude, longitude' },
        { status: 400 }
      );
    }

    // -------- STEP 3: Create user data object --------
    const userData = {
      id: userId,
      lat: latitude,
      lng: longitude,
      lastSeen: Date.now(),
    };

    // -------- STEP 4: Store in database --------
    // Uses Redis if configured, otherwise in-memory storage
    // { ex: 300 } = expire after 300 seconds (5 minutes)
    await set(`user:${userId}`, userData, { ex: 300 });

    // -------- STEP 5: Return success response --------
    return NextResponse.json({
      success: true,
      message: 'Location registered successfully',
      user: userData,
    });

  } catch (error) {
    console.error('Error saving location:', error);
    return NextResponse.json(
      { error: 'Failed to save location' },
      { status: 500 }
    );
  }
}

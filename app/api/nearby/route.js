// ============================================
// ROUTE.JS - API route for finding nearby users
// ============================================
// Handles GET requests to /api/nearby

import { NextResponse } from 'next/server';

// Import our storage abstraction (works with Redis OR in-memory)
import { keys, mget } from '../../../lib/storage';

// ============================================
// HAVERSINE FORMULA - Calculate distance on Earth's surface
// ============================================
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth's radius in meters

  const toRadians = (degrees) => degrees * (Math.PI / 180);

  const φ1 = toRadians(lat1);
  const φ2 = toRadians(lat2);
  const Δφ = toRadians(lat2 - lat1);
  const Δλ = toRadians(lng2 - lng1);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c * 100) / 100;
}

// ============================================
// GET HANDLER - Find users within radius
// ============================================
export async function GET(request) {
  try {
    // -------- STEP 1: Parse query parameters --------
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const radius = searchParams.get('radius');

    // -------- STEP 2: Validate parameters --------
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const searchRadius = parseFloat(radius) || 1000;

    if (!userId || isNaN(userLat) || isNaN(userLng)) {
      return NextResponse.json(
        { error: 'Missing or invalid parameters: userId, lat, lng' },
        { status: 400 }
      );
    }

    // -------- STEP 3: Get all user keys --------
    const userKeys = await keys('user:*');

    if (userKeys.length === 0) {
      return NextResponse.json({
        nearbyUsers: [],
        totalUsersOnline: 0,
        searchRadius,
      });
    }

    // -------- STEP 4: Fetch all user data --------
    const users = await mget(...userKeys);

    // -------- STEP 5: Filter users by distance --------
    const nearbyUsers = [];

    for (const user of users) {
      if (!user || user.id === userId) {
        continue;
      }

      const distance = calculateDistance(userLat, userLng, user.lat, user.lng);

      if (distance <= searchRadius) {
        nearbyUsers.push({
          id: user.id,
          lat: user.lat,
          lng: user.lng,
          distance: distance,
          lastSeen: user.lastSeen,
        });
      }
    }

    // -------- STEP 6: Sort by distance --------
    nearbyUsers.sort((a, b) => a.distance - b.distance);

    // -------- STEP 7: Return results --------
    return NextResponse.json({
      nearbyUsers,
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

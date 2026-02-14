// ============================================
// STORAGE.JS - Abstraction layer for data storage
// ============================================
// This file provides a unified interface for storing user data.
// It uses Upstash Redis in production, but falls back to
// in-memory storage for local development without Redis.

// ============================================
// IN-MEMORY STORAGE (Fallback for local dev)
// ============================================
// This is a simple Map that stores data in memory.
// WARNING: Data is lost when the server restarts!
// Only use this for testing, not production.
const memoryStore = new Map();

// Track expiration times for in-memory entries
const expirationTimes = new Map();

// ============================================
// REDIS CLIENT (Production)
// ============================================
// Try to create a Redis client, but don't crash if env vars are missing
let redis = null;

// Check if Redis environment variables are set
const hasRedisConfig =
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN;

if (hasRedisConfig) {
  // Only import and initialize Redis if config exists
  const { Redis } = require('@upstash/redis');
  redis = Redis.fromEnv();
  console.log('✅ Using Upstash Redis for storage');
} else {
  console.log('⚠️ No Redis config found. Using in-memory storage (data will not persist!)');
}

// ============================================
// STORAGE INTERFACE
// ============================================
// These functions work with either Redis or in-memory storage

/**
 * Set a value with optional expiration
 * @param {string} key - The key to store
 * @param {any} value - The value to store (will be JSON serialized)
 * @param {object} options - Options like { ex: 300 } for 300 second expiration
 */
export async function set(key, value, options = {}) {
  if (redis) {
    // Use Redis in production
    return await redis.set(key, value, options);
  } else {
    // Use in-memory storage for local dev
    memoryStore.set(key, value);

    // Handle expiration for in-memory
    if (options.ex) {
      const expiresAt = Date.now() + (options.ex * 1000);
      expirationTimes.set(key, expiresAt);

      // Set a timeout to delete the key when it expires
      setTimeout(() => {
        memoryStore.delete(key);
        expirationTimes.delete(key);
      }, options.ex * 1000);
    }

    return 'OK';
  }
}

/**
 * Get a value by key
 * @param {string} key - The key to retrieve
 * @returns {any} The stored value, or null if not found
 */
export async function get(key) {
  if (redis) {
    return await redis.get(key);
  } else {
    // Check if key has expired
    const expiresAt = expirationTimes.get(key);
    if (expiresAt && Date.now() > expiresAt) {
      memoryStore.delete(key);
      expirationTimes.delete(key);
      return null;
    }
    return memoryStore.get(key) || null;
  }
}

/**
 * Get all keys matching a pattern
 * @param {string} pattern - Pattern like "user:*"
 * @returns {string[]} Array of matching keys
 */
export async function keys(pattern) {
  if (redis) {
    return await redis.keys(pattern);
  } else {
    // Clean up expired keys first
    const now = Date.now();
    for (const [key, expiresAt] of expirationTimes.entries()) {
      if (now > expiresAt) {
        memoryStore.delete(key);
        expirationTimes.delete(key);
      }
    }

    // Convert pattern to regex (simple wildcard support)
    // "user:*" becomes /^user:.*$/
    const regexPattern = pattern
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    const regex = new RegExp(`^${regexPattern}$`);

    // Filter keys that match the pattern
    return Array.from(memoryStore.keys()).filter(key => regex.test(key));
  }
}

/**
 * Get multiple values at once
 * @param  {...string} keyList - Keys to retrieve
 * @returns {any[]} Array of values (null for missing keys)
 */
export async function mget(...keyList) {
  if (redis) {
    return await redis.mget(...keyList);
  } else {
    // Map each key to its value (or null if not found)
    return keyList.map(key => {
      const expiresAt = expirationTimes.get(key);
      if (expiresAt && Date.now() > expiresAt) {
        memoryStore.delete(key);
        expirationTimes.delete(key);
        return null;
      }
      return memoryStore.get(key) || null;
    });
  }
}

/**
 * Check if we're using Redis or in-memory storage
 * @returns {boolean} True if using Redis
 */
export function isUsingRedis() {
  return redis !== null;
}

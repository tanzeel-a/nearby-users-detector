// ============================================
// NEXT.CONFIG.JS - Next.js configuration file
// ============================================
// This file customizes how Next.js builds and runs your app
// It's automatically loaded by Next.js when you run dev/build/start

/** @type {import('next').NextConfig} */
// The line above is a JSDoc type hint for better IDE autocomplete
const nextConfig = {
  // -------- REACT STRICT MODE --------
  // Enables additional checks and warnings for React components
  // Helps catch potential problems during development
  // Components render twice in dev mode (but not in production)
  reactStrictMode: true,

  // -------- IMAGE CONFIGURATION --------
  // Since we're using external images (Leaflet markers from GitHub),
  // we need to whitelist those domains
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'cdnjs.cloudflare.com',
      },
    ],
  },
};

// Export the configuration
// 'module.exports' is Node.js's way of exporting (CommonJS)
// Next.js config files use CommonJS, not ES modules
module.exports = nextConfig;

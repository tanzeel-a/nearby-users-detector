// ============================================
// PAGE.JS - The main homepage of our app
// ============================================
// In Next.js App Router, page.js is the actual page content
// This file represents the "/" (root) route

// Import our Map component (we'll create this next)
// The Map uses browser APIs (window, navigator), so it must be a Client Component
import Map from '../components/Map';

// This is a Server Component by default in Next.js 13+
// Server Components run on the server and send HTML to the browser
// They're great for SEO and initial page load speed
export default function Home() {
  return (
    // Main container div with our CSS class
    <main className="container">
      {/* Page title */}
      <h1>📍 Nearby Users Detector</h1>

      {/*
        The Map component handles all the interactive functionality:
        - Getting user location
        - Displaying the map
        - Finding nearby users
        - Updating location periodically

        We separate this into its own component because:
        1. It needs to be a Client Component (uses browser APIs)
        2. Keeps this page.js clean and simple
        3. Makes the code more organized and reusable
      */}
      <Map />
    </main>
  );
}

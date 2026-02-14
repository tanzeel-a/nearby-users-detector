// ============================================
// LAYOUT.JS - The root layout for all pages
// ============================================
// In Next.js App Router, layout.js wraps all pages
// It's like a "template" that stays consistent across pages
// This is where we put things like <html>, <head>, global styles

// Import global CSS styles (we'll create this file)
import './globals.css';

// 'metadata' is a special Next.js export for SEO
// It sets the page title, description, etc. in the <head>
export const metadata = {
  title: 'Nearby Users Detector',
  description: 'Find users near your location in real-time',
};

// RootLayout is the main component that wraps all pages
// 'children' is whatever page content gets rendered inside
export default function RootLayout({ children }) {
  return (
    // The <html> tag - lang="en" helps screen readers and SEO
    <html lang="en">
      {/*
        The <body> tag contains all visible content
        'children' will be replaced with the actual page content
      */}
      <body>{children}</body>
    </html>
  );
}

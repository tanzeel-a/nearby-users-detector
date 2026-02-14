// ============================================
// MAP.JS - The main interactive map component
// ============================================

// 'use client' tells Next.js this is a Client Component
// Client Components run in the browser (not on the server)
// We MUST use this because:
// 1. Leaflet needs the 'window' object (only exists in browser)
// 2. We use browser APIs like navigator.geolocation
// 3. We use React hooks like useState and useEffect
'use client';

// -------- REACT IMPORTS --------
// useState: Lets us store and update data that changes (like user location)
// useEffect: Lets us run code after the component renders (like fetching data)
// useRef: Lets us keep a reference to something without re-rendering
import { useState, useEffect, useRef } from 'react';

// ============================================
// MAIN MAP COMPONENT
// ============================================
export default function Map() {
  // -------- STATE VARIABLES --------
  // useState returns [currentValue, functionToUpdateIt]
  // When state changes, React re-renders the component

  // Status message shown to the user
  const [status, setStatus] = useState('Requesting location permission...');

  // User's current coordinates (null until we get them)
  const [coords, setCoords] = useState(null);

  // List of nearby users from the API
  const [nearbyUsers, setNearbyUsers] = useState([]);

  // Search radius in meters (default 1000m = 1km)
  const [radius, setRadius] = useState(1000);

  // Total number of users online
  const [totalOnline, setTotalOnline] = useState(0);

  // Whether the map has been initialized
  const [mapReady, setMapReady] = useState(false);

  // -------- REFS --------
  // useRef stores values that persist between renders without causing re-renders
  // Perfect for storing the Leaflet map instance and markers

  const mapRef = useRef(null);         // The Leaflet map instance
  const mapContainerRef = useRef(null); // The DOM element for the map
  const userMarkerRef = useRef(null);   // Marker for user's location
  const nearbyMarkersRef = useRef([]);  // Array of markers for nearby users
  const userIdRef = useRef(null);       // The user's anonymous ID
  const leafletRef = useRef(null);      // Store Leaflet library reference

  // ============================================
  // GENERATE OR GET USER ID
  // ============================================
  // Creates a random anonymous ID and stores it in localStorage
  const getOrCreateUserId = () => {
    // Check if we already have an ID stored
    let stored = localStorage.getItem('nearbyUserId');
    if (stored) return stored;

    // Generate new random ID
    // Math.random() → 0.123456789
    // .toString(36) → converts to base-36 (0-9 and a-z)
    // .substring(2, 10) → takes 8 characters after "0."
    const newId = 'user_' + Math.random().toString(36).substring(2, 10);
    localStorage.setItem('nearbyUserId', newId);
    return newId;
  };

  // ============================================
  // INITIALIZE MAP (runs once when component mounts)
  // ============================================
  useEffect(() => {
    // Generate user ID
    userIdRef.current = getOrCreateUserId();

    // Dynamically import Leaflet (only works in browser)
    // We do this because Leaflet requires 'window' which doesn't exist on server
    const initializeMap = async () => {
      // Import Leaflet dynamically
      // We need .default because Leaflet uses a default export
      const leafletModule = await import('leaflet');
      const L = leafletModule.default;
      leafletRef.current = L;

      // Import Leaflet CSS
      await import('leaflet/dist/leaflet.css');

      // Fix Leaflet's default icon paths (a known issue with bundlers)
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      });

      // Now get user's location
      if (!navigator.geolocation) {
        setStatus('❌ Geolocation is not supported by your browser');
        return;
      }

      // Request location permission
      navigator.geolocation.getCurrentPosition(
        // SUCCESS callback
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoords({ lat: latitude, lng: longitude });

          // Create the map if it doesn't exist yet
          if (!mapRef.current && mapContainerRef.current) {
            // L.map() creates a new Leaflet map
            // First argument: DOM element or its ID
            // setView([lat, lng], zoomLevel): centers map and sets zoom
            mapRef.current = L.map(mapContainerRef.current).setView(
              [latitude, longitude],
              15  // Zoom level 15 = neighborhood view
            );

            // Add OpenStreetMap tiles
            // Tiles are the actual map images loaded in a grid
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
            }).addTo(mapRef.current);

            // Add marker for user's location
            userMarkerRef.current = L.marker([latitude, longitude])
              .addTo(mapRef.current)
              .bindPopup('📍 You are here!')
              .openPopup();

            setMapReady(true);
          }

          // Register location with the server
          await registerLocation(latitude, longitude);
        },

        // ERROR callback
        (error) => {
          const messages = {
            1: '❌ Location permission denied. Please enable it.',
            2: '❌ Location information unavailable.',
            3: '❌ Location request timed out.',
          };
          setStatus(messages[error.code] || '❌ Unknown error occurred.');
        },

        // OPTIONS
        {
          enableHighAccuracy: true,  // Use GPS if available
          timeout: 10000,            // Wait max 10 seconds
          maximumAge: 60000          // Accept cached position up to 1 min old
        }
      );
    };

    initializeMap();

    // Cleanup function - runs when component unmounts
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []); // Empty array means this runs once on mount

  // ============================================
  // KEEP-ALIVE: Update location every 2 minutes
  // ============================================
  useEffect(() => {
    // Don't start interval until we have coordinates
    if (!coords) return;

    // setInterval runs a function repeatedly
    // 120000ms = 2 minutes
    const interval = setInterval(() => {
      registerLocation(coords.lat, coords.lng);
    }, 120000);

    // Cleanup: stop the interval when component unmounts
    return () => clearInterval(interval);
  }, [coords]); // Re-run if coords change

  // ============================================
  // REGISTER LOCATION WITH SERVER
  // ============================================
  const registerLocation = async (lat, lng) => {
    try {
      // fetch() makes HTTP requests
      // We're sending a POST request to our API route
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',  // Tell server we're sending JSON
        },
        // JSON.stringify converts JS object to JSON string
        body: JSON.stringify({
          userId: userIdRef.current,
          latitude: lat,
          longitude: lng,
        }),
      });

      // Parse the JSON response
      const data = await response.json();

      if (data.success) {
        setStatus(`✅ Location registered! Your ID: ${userIdRef.current}`);
      } else {
        setStatus(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      console.error('Registration error:', error);
      setStatus('❌ Failed to register location');
    }
  };

  // ============================================
  // FIND NEARBY USERS
  // ============================================
  const findNearbyUsers = async () => {
    if (!coords) return;

    setStatus('🔍 Searching for nearby users...');

    try {
      // Build URL with query parameters
      const url = `/api/nearby?userId=${encodeURIComponent(userIdRef.current)}&lat=${coords.lat}&lng=${coords.lng}&radius=${radius}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.error) {
        setStatus(`❌ Error: ${data.error}`);
        return;
      }

      // Update state with results
      setNearbyUsers(data.nearbyUsers);
      setTotalOnline(data.totalUsersOnline);
      setStatus(`✅ Found ${data.nearbyUsers.length} nearby user(s) | ${data.totalUsersOnline} total online`);

      // Update map markers
      updateMapMarkers(data.nearbyUsers);
    } catch (error) {
      console.error('Search error:', error);
      setStatus('❌ Failed to search for users');
    }
  };

  // ============================================
  // UPDATE MAP MARKERS
  // ============================================
  const updateMapMarkers = (users) => {
    const L = leafletRef.current;
    if (!L || !mapRef.current) return;

    // Remove existing nearby user markers
    nearbyMarkersRef.current.forEach((marker) => {
      mapRef.current.removeLayer(marker);
    });
    nearbyMarkersRef.current = [];

    // Add new markers for each nearby user
    users.forEach((user) => {
      const marker = L.marker([user.lat, user.lng], {
        // Red marker icon for nearby users
        icon: L.icon({
          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        }),
      })
        .addTo(mapRef.current)
        .bindPopup(`👤 ${user.id}<br>📏 ${formatDistance(user.distance)} away`);

      nearbyMarkersRef.current.push(marker);
    });
  };

  // ============================================
  // FORMAT DISTANCE FOR DISPLAY
  // ============================================
  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  };

  // ============================================
  // RENDER THE COMPONENT
  // ============================================
  return (
    <>
      {/* Status message */}
      <div className="status">{status}</div>

      {/* Controls: radius input and search button */}
      <div className="controls">
        <label>
          Radius (meters):
          <input
            type="number"
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            min="100"
            step="100"
          />
        </label>
        <button onClick={findNearbyUsers} disabled={!mapReady}>
          🔄 Find Nearby Users
        </button>
      </div>

      {/* Map container */}
      {/* ref={mapContainerRef} gives us access to this DOM element */}
      <div className="map-container" ref={mapContainerRef}>
        {!mapReady && <div className="loading">Loading map...</div>}
      </div>

      {/* List of nearby users */}
      <div className="user-list">
        <h3>Nearby Users</h3>
        {nearbyUsers.length === 0 ? (
          <p>Click "Find Nearby Users" to search</p>
        ) : (
          nearbyUsers.map((user) => (
            <div key={user.id} className="user-card">
              <span>👤 {user.id}</span>
              <span className="distance">{formatDistance(user.distance)}</span>
            </div>
          ))
        )}
      </div>
    </>
  );
}

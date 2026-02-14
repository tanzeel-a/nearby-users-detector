# Nearby Users Detector

A simple Node.js app that shows users who are near your location. Built for Vercel deployment.

## How It Works

1. When you open the website, it asks for location permission
2. Your location is sent to the server and stored in Upstash Redis (expires after 5 minutes)
3. Click "Find Nearby Users" to see who else is within your specified radius
4. Other users appear as red markers on the map

## Tech Stack

- **Backend**: Node.js serverless functions (Vercel)
- **Database**: Upstash Redis (serverless Redis database)
- **Maps**: Leaflet.js + OpenStreetMap (free, open source)
- **Frontend**: Vanilla HTML/CSS/JavaScript

## Setup Instructions

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Set Up Upstash Redis (Required!)

**Option A: Via Vercel (Recommended)**
1. Go to [vercel.com](https://vercel.com) and sign in
2. Create a new project or select existing one
3. Go to "Storage" tab → "Create Database"
4. Select "Upstash" → "Redis"
5. Give it a name and click "Create"
6. Environment variables are automatically configured!

**Option B: Via Upstash Directly**
1. Go to [upstash.com](https://upstash.com) and create an account
2. Create a new Redis database (free tier available)
3. Go to "REST API" section
4. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

### Step 3: Set Up Environment Variables (for local dev)

Create a `.env` file in the project root:

```bash
UPSTASH_REDIS_REST_URL="https://your-database.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-token-here"
```

### Step 4: Deploy to Vercel

```bash
# Install Vercel CLI if you haven't
npm install -g vercel

# Deploy (follow the prompts)
vercel

# For production deployment
vercel --prod
```

### Step 5: Test Locally (Optional)

```bash
npm run dev
```

This runs the Vercel development server on `http://localhost:3000`.

## Project Structure

```
distance-detector/
├── api/
│   ├── register.js   # POST /api/register - Save user location
│   └── nearby.js     # GET /api/nearby - Find nearby users
├── public/
│   └── index.html    # Frontend with map
├── package.json      # Dependencies
├── vercel.json       # Vercel routing config
├── .env.example      # Example environment variables
├── .gitignore        # Files to ignore in git
└── README.md         # This file
```

## API Endpoints

### POST /api/register
Registers or updates a user's location.

**Request Body:**
```json
{
  "userId": "user_abc123",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

**Response:**
```json
{
  "success": true,
  "message": "Location registered successfully",
  "user": { "id": "user_abc123", "lat": 40.7128, "lng": -74.006 }
}
```

### GET /api/nearby
Finds users within a specified radius.

**Query Parameters:**
| Parameter | Type   | Required | Description                    |
|-----------|--------|----------|--------------------------------|
| userId    | string | Yes      | Your user ID (excluded from results) |
| lat       | number | Yes      | Your latitude                  |
| lng       | number | Yes      | Your longitude                 |
| radius    | number | No       | Search radius in meters (default: 1000) |

**Example:**
```
/api/nearby?userId=user_abc&lat=40.7&lng=-74&radius=2000
```

**Response:**
```json
{
  "nearbyUsers": [
    { "id": "user_xyz", "lat": 40.71, "lng": -74.01, "distance": 150 }
  ],
  "totalUsersOnline": 5,
  "searchRadius": 2000
}
```

## How Distance is Calculated

The app uses the **Haversine formula** to calculate distances between two points on Earth. This formula accounts for the Earth's curvature, making it accurate for geographic distances.

## Privacy Notes

- User IDs are randomly generated (anonymous)
- Locations auto-expire after 5 minutes of inactivity
- No personal information is collected
- Data is stored only in Upstash Redis

## Troubleshooting

**"Failed to save location" error:**
- Make sure Upstash Redis is set up correctly
- Verify environment variables are configured in Vercel

**"Location permission denied":**
- Enable location access in your browser settings
- HTTPS is required for geolocation (Vercel provides this automatically)

**Map not loading:**
- Check your internet connection
- Some ad blockers may block OpenStreetMap tiles

**No users showing up:**
- You need multiple people on the site at the same time
- Try opening in multiple browser tabs/devices for testing
- Make sure you're within the search radius of each other

## License

MIT

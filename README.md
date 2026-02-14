# Nearby Users Detector

A Next.js app that shows users who are near your location. Built for Vercel deployment.

## How It Works

1. When you open the website, it asks for location permission
2. Your location is sent to the server and stored in Upstash Redis (expires after 5 minutes)
3. Click "Find Nearby Users" to see who else is within your specified radius
4. Other users appear as red markers on the map

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Upstash Redis (serverless Redis)
- **Maps**: Leaflet.js + OpenStreetMap (free, open source)
- **Styling**: CSS (minimal UI)
- **Deployment**: Vercel

## Project Structure (Next.js App Router)

```
distance-detector/
├── app/                        # Next.js App Router directory
│   ├── layout.js               # Root layout (wraps all pages)
│   ├── page.js                 # Homepage (/ route)
│   ├── globals.css             # Global styles
│   └── api/                    # API routes
│       ├── register/
│       │   └── route.js        # POST /api/register
│       └── nearby/
│           └── route.js        # GET /api/nearby
├── components/
│   └── Map.js                  # Interactive map component
├── next.config.js              # Next.js configuration
├── package.json                # Dependencies
├── .env.example                # Example environment variables
├── .gitignore
└── README.md
```

## Setup Instructions

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Set Up Upstash Redis

**Option A: Via Vercel (Recommended)**
1. Go to [vercel.com](https://vercel.com) and sign in
2. Create a new project or select existing one
3. Go to "Storage" tab → "Create Database"
4. Select "Upstash" → "Redis"
5. Environment variables are automatically configured!

**Option B: Via Upstash Directly**
1. Go to [upstash.com](https://upstash.com) and create an account
2. Create a new Redis database (free tier available)
3. Go to "REST API" section
4. Copy the values for your `.env.local` file

### Step 3: Set Up Environment Variables (for local dev)

Create a `.env.local` file:

```bash
UPSTASH_REDIS_REST_URL="https://your-database.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-token-here"
```

### Step 4: Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Step 5: Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Production deploy
vercel --prod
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

### GET /api/nearby

Finds users within a specified radius.

**Query Parameters:**
| Parameter | Type   | Required | Default | Description |
|-----------|--------|----------|---------|-------------|
| userId    | string | Yes      | -       | Your user ID |
| lat       | number | Yes      | -       | Your latitude |
| lng       | number | Yes      | -       | Your longitude |
| radius    | number | No       | 1000    | Search radius (meters) |

**Example:**
```
/api/nearby?userId=user_abc&lat=40.7&lng=-74&radius=2000
```

## Key Concepts Explained

### Server vs Client Components

- **Server Components** (default): Run on the server, great for SEO
- **Client Components** (`'use client'`): Run in browser, needed for interactivity

Our `Map.js` is a Client Component because it uses browser APIs like `navigator.geolocation` and Leaflet.

### App Router File Conventions

| File | Purpose |
|------|---------|
| `layout.js` | Shared UI wrapper for pages |
| `page.js` | The actual page content |
| `route.js` | API endpoint handler |
| `globals.css` | Global styles |

### Haversine Formula

Calculates distance between two points on Earth's surface, accounting for curvature. More accurate than simple Euclidean distance for geographic coordinates.

## Privacy

- Anonymous random user IDs
- Locations auto-expire after 5 minutes
- No personal information collected

## Troubleshooting

**"Failed to save location"**
- Check Upstash Redis is configured
- Verify environment variables are set

**"Location permission denied"**
- Enable location in browser settings
- HTTPS required (Vercel provides this)

**Map not loading**
- Check internet connection
- Try disabling ad blockers

## License

MIT

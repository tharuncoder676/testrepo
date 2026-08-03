# Sentinel Dispatch

Sentinel Dispatch is a deployable emergency vehicle dispatch project built with Next.js. It uses normal email/password login, role-based screens for Dispatchers and Responders, Min-Heap priority scheduling, nearest-unit dispatching, Dijkstra shortest-path routing, and optional Google Maps live directions.

## Features

- Normal email/password login with local demo accounts
- Dispatcher role for creating and dispatching emergency requests
- Responder role for viewing active routes
- Min-Heap `DispatchQueue` for Critical, Moderate, and Low severity cases
- Dijkstra routing using `d_v = min(d_v, d_u + w_uv)`
- Automatic nearest available responder assignment
- SLA risk badge, route timeline, fleet status, and response-time savings
- Google Maps route drawing when an API key is provided
- Browser GPS support with one-time location and live tracking mode
- Fallback visual graph map when no API key is configured
- Local browser storage for demo users and incidents

## Demo Accounts

```text
Dispatcher
Email: dispatcher@sentinel.local
Password: dispatcher123

Responder
Email: responder@sentinel.local
Password: responder123
```

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Google Maps Setup

The app works without Google Maps, but it becomes more realistic when you add a browser API key.

1. Create a Google Maps Platform API key with billing enabled.
2. Enable **Maps JavaScript API**.
3. Enable **Directions API (Legacy)** for the browser `DirectionsService`.
4. Optional but useful later: enable **Places API** if you want real address search/autocomplete instead of the demo incident nodes.
5. Restrict the key to your Vercel domain and local development URLs.
6. Restrict the key to the APIs above.
7. Create `.env.local` from `.env.example`:

```bash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_browser_key_here
```

Restart the local server after adding the key.

The live GPS buttons use browser geolocation, so the site must run on `localhost` during development or `https://` after deployment. The browser will ask the responder/dispatcher for permission before sharing location.

If GPS says permission denied, open the browser site settings for the app, set **Location** to **Allow**, then reload. The **Demo GPS** button is included for classroom/demo situations where the browser blocks GPS or the device has no location sensor.

## Vercel Production Checklist

- Add `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in Vercel Project Settings > Environment Variables.
- In Google Cloud key restrictions, allow your exact Vercel domain, for example `https://your-project.vercel.app/*`.
- Keep `Maps JavaScript API` and `Directions API` enabled for that key.
- Deploy over HTTPS. Browser GPS will not work on plain `http://` except on `localhost`.
- Test on a phone or laptop browser and click **Allow** when the location permission prompt appears.

## Deploy to Vercel

1. Push this project to a GitHub repository.
2. Open [Vercel](https://vercel.com/new) and import the repository.
3. Keep the default framework setting as `Next.js`.
4. Add this environment variable in Vercel if you want Google Maps:

```text
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
```

5. Click **Deploy**.

No environment variables are required for demo/fallback mode.

## Project Structure

```text
app/page.tsx              Main dashboard and login UI
app/api/route/route.ts    Vercel API route for route calculation
lib/dispatchQueue.ts      Min-Heap priority queue implementation
lib/roadGraph.ts          Dijkstra shortest-path implementation
lib/demoData.ts           Demo road network, fleet, users, and incidents
types.ts                  Shared TypeScript types
```

## Credits

Created by Nithya D, Harini S, and Myuri sri under the guidance of Dr. M. Mahaveerkanan.

## Note

This project uses local browser storage to keep setup simple for a capstone/demo deployment. For production, replace local storage authentication with a real backend authentication system and hashed passwords.

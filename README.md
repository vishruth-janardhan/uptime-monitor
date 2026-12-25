# URL Uptime & Health Monitor

A MERN app that checks your websites every minute and shows if they are UP or DOWN.

## Features
- Register and log in (bcrypt password hashing, JWT)
- Add and delete URLs (up to 20 per user)
- Automatic check every 60 seconds with a 10 second timeout
- DOWN after 3 failures in a row, UP after 1 success
- Response time, uptime percentage, recent checks and downtime incidents
- Blocks local and private addresses (SSRF protection)
- Limits repeated login and register attempts

## Tech stack
MongoDB Atlas, Express, React (Vite), Node.js

## Run locally
Create `server/.env` with your own values:

```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
PORT=5000
```

Backend:

```
cd server
npm install
node index.js
```

Frontend (second terminal):

```
cd client
npm install
npm run dev
```

Open http://localhost:5173

## Screenshot
![Dashboard](screenshots/dashboard.png)

## Testing done
Tested by hand: register, login, blocked access without login, add, view, delete, UP, DOWN, and recovery.

## Code0 usage
See [CODE0_NOTES.md](CODE0_NOTES.md).
I used Code0 for three activities:
1. Reviewing the Monitor model, which led to limiting check history.
2. Reviewing the Dashboard, which led to fixing a stale error message.
3. Reviewing URL validation and checking its claims against the code.

## Architecture
- `client/`: React (Vite) login screen and dashboard. It calls `/api` through the Vite proxy.
- `server/routes/`: Express routes for authentication and monitors.
- `server/middleware/`: JWT check for protected routes.
- `server/models/`: Mongoose models for users and monitors.
- `server/utils/`: URL validation and the background checker, which runs every 60 seconds.

## Known limitations
- Redirects are not followed, so a 3xx response counts as UP.
- The DNS lookup when adding a URL has no custom timeout.
- All URLs are checked at once by one server, which will not scale to many users.
- The login token is stored in localStorage.
- No email or other alerts, and no automated tests.
- Not deployed; it runs locally.

# CutLink

**CutLink** is a full-stack URL Shortener and Analytics Engine built with Node.js, Express, TypeScript, MongoDB, Redis, BullMQ, React, Tailwind CSS, and Recharts.

It supports instant **guest URL shortening** directly from the public homepage without registration, as well as **authenticated accounts** for persistent link management, custom aliases, expiration control, Redis-cached redirects, and asynchronous click analytics.

---

## Key Features

- **Public URL Shortener (`/`):** Shorten URLs immediately without logging in, with optional custom aliases, optional expiration, one-click copy, and browser-local recent link history (`localStorage`).
- **Authentication:** JWT-based registration, login, and protected routes with `bcrypt` password hashing and endpoint rate limiting.
- **Link Management:** Create, list (with pagination and status filters), edit, activate/deactivate, and delete owned links.
- **Fast Redirection Engine:** Public `GET /:shortCode` endpoint using Redis caching (1-hour default TTL, clamped to link expiration) with automatic MongoDB fallback on cache miss or Redis errors.
- **Asynchronous Click Analytics:** Non-blocking click capture via first-party anonymous cookie (`cutlink_vid`), BullMQ job queue, and background worker persisting `ClickEvent` records and incrementing `Link.clicks`.
- **Analytics Dashboard:** Overview metrics, daily click trends (Recharts), top-performing links, recent click activity, and per-link referrer, device, browser, and OS breakdowns.
- **SSRF & URL Safety:** Validates `http:`/`https:` schemes, blocks embedded credentials, and checks both literal IPs and DNS-resolved IPv4/IPv6 addresses against private, loopback, and reserved ranges.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express 4, TypeScript 5, Zod, Helmet, CORS, cookie-parser, express-rate-limit |
| **Database & Cache** | MongoDB (Mongoose 8), Redis (`redis` v5 + `ioredis` for BullMQ) |
| **Background Jobs** | BullMQ (`Queue` + `Worker`), `ua-parser-js` |
| **Auth & Security** | `jsonwebtoken`, `bcrypt` |

---

## Architecture Overview

1. **Client (`client/`):** React SPA served by Vite (`localhost:3000` in dev, proxying `/api` to `localhost:5000`). Uses route-level `React.lazy()` code splitting and an Axios service layer with JWT interceptors.
2. **API & Redirect Server (`server/`):** Express app handling `/api/v1/health`, `/api/v1/auth/*`, `/api/v1/links/*`, `/api/v1/analytics/*`, and public `GET /:shortCode` redirects.
3. **Cache Layer (Redis):** Stores active short-code mappings (`cutlink:link:<shortCode>`) for fast `302` redirects and invalidates keys on link edits, deactivation, or deletion.
4. **Async Analytics (BullMQ + MongoDB):** On redirect, a non-blocking job is added to the `cutlink-clicks` BullMQ queue. The worker parses User-Agent metadata, writes a `ClickEvent` document, and increments `Link.clicks` in MongoDB.

For full details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Project Structure

```text
CutLink/
├── client/                     # React + TypeScript + Vite frontend
│   ├── src/
│   │   ├── components/         # Layout, modals, StatCard, ClickTrendChart, ProtectedRoute
│   │   ├── context/            # AuthContext (JWT session state)
│   │   ├── pages/              # HomePage, LoginPage, DashboardPage, LinksPage, LinkAnalyticsPage
│   │   ├── services/           # Axios client & API service modules
│   │   ├── types/              # TypeScript API response interfaces
│   │   ├── App.tsx             # Router & lazy-loaded routes
│   │   ├── index.css           # Tailwind CSS & dark theme tokens
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── server/                     # Node.js + Express + TypeScript backend
│   ├── src/
│   │   ├── config/             # env.ts (Zod), db.ts (Mongoose), redis.ts
│   │   ├── middleware/         # auth.ts, errorHandler.ts, rateLimiter.ts
│   │   ├── models/             # User.ts, Link.ts, ClickEvent.ts
│   │   ├── queues/             # clickQueue.ts (BullMQ Queue)
│   │   ├── routes/             # health.ts, auth.ts, links.ts, analytics.ts, redirect.ts
│   │   ├── utils/              # shortCode.ts, urlValidator.ts, linkCache.ts, userAgent.ts, analyticsQueries.ts
│   │   ├── workers/            # clickWorker.ts (BullMQ Worker)
│   │   ├── app.ts              # Express middleware & route mounting
│   │   └── server.ts           # Startup & graceful shutdown
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── docs/                       # Technical & educational documentation
└── README.md
```

---

## Prerequisites

- **Node.js 20.19+ or 22.12+** (tested on `v22.9.0`) and **npm** `v10+`. Check with: `node -v`
- **MongoDB** `6+` or `8+` (`mongodb://localhost:27017` or MongoDB Atlas URI)
- **Redis** `6+` or `7+` (`redis://localhost:6379` or hosted Redis URI)

### Windows setup

Choose one of these two options to run MongoDB and Redis on Windows:

**Option A — Docker Desktop (local containers):**

```powershell
# Start MongoDB
docker run -d --name cutlink-mongo -p 27017:27017 mongo:7

# Start Redis
docker run -d --name cutlink-redis -p 6379:6379 redis:7-alpine
```

Then keep the default `MONGODB_URI=mongodb://localhost:27017/cutlink` and `REDIS_URL=redis://localhost:6379` in `server/.env`.

**Option B — Free cloud tiers (no local database install):**

1. Create a free cluster on **MongoDB Atlas**, copy the connection string (`mongodb+srv://...`), and paste it into `MONGODB_URI=` in `server/.env`.
2. Create a free database on a hosted Redis provider (such as **Redis Cloud** or **Upstash**), copy the connection string (`redis://...` or `rediss://...`), and paste it into `REDIS_URL=` in `server/.env`.

*(Note: Free-tier limits and availability are set by each provider and may change over time.)*

---

## Installation & Environment Setup

### 1. Install Dependencies

```powershell
# Backend
cd server
npm ci

# Frontend
cd ../client
npm ci
```

### 2. Configure Environment Variables

Copy the example environment files:

```powershell
# From server/
Copy-Item .env.example .env

# From client/ (optional; defaults to /api/v1 via Vite proxy)
Copy-Item .env.example .env
```

Generate a fresh JWT secret for the backend with `node -p "require('node:crypto').randomBytes(32).toString('hex')"` and set it in your local server environment file.

#### Backend Variables (`server/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | No | `5000` | HTTP server port |
| `BASE_URL` | No | `http://localhost:5000` | Base URL used to build `shortUrl` |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Allowed frontend origin(s), comma-separated or `*` |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string (`mongodb://...` or `mongodb+srv://...`) |
| `REDIS_URL` | **Yes** | — | Redis connection string (`redis://...` or `rediss://...`) |
| `JWT_SECRET` | **Yes** | — | Secret key for signing JWTs (minimum 32 characters) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration (e.g. `1h`, `7d`) |

#### Frontend Variables (`client/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `/api/v1` | API base URL (uses Vite dev proxy `/api` → `http://localhost:5000` by default) |

---

## Running Locally

Start **MongoDB** and **Redis**, then run the backend and frontend in two separate terminals:

```powershell
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend (http://localhost:3000)
cd client
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Build & Verification Commands

```powershell
# Backend typecheck & build
cd server
npm run typecheck
npm run build
npm start            # Runs compiled dist/server.js

# Frontend typecheck & production build
cd client
npm run typecheck
npm run build        # Outputs production bundle to client/dist/
npm run preview      # Previews built bundle locally
```

---

## Production Deployment Prerequisites

1. Set `NODE_ENV=production`, a strong random `JWT_SECRET` (32+ chars), production `BASE_URL`, and exact `CORS_ORIGIN`.
2. Provision managed MongoDB (e.g., MongoDB Atlas) and Redis (with persistence enabled if queue durability is required).
3. Build both projects (`npm run build` in `server/` and `client/`), run `node dist/server.js` behind a reverse proxy (Nginx / Caddy / cloud load balancer) with HTTPS enabled, and serve `client/dist/` as static assets.

---

## Educational Project and Abuse Disclaimer

CutLink is an educational project. URL shorteners can be abused for phishing, malware and spam. Anyone who deploys it publicly is responsible for abuse protection, rate limiting, malicious-link checks, and legal compliance. Provided as-is.

---

## Privacy and Cookie Note

CutLink sets a first-party cookie (`cutlink_vid`) to count unique visitors, and stores browser, OS, device and referrer hostname per click. It does not store IP addresses or location. If you deploy it with real users, you are responsible for privacy law compliance and for telling your users about the cookie.

---

## Troubleshooting

- **`Redis connection failed after 3 retries` / `ECONNREFUSED`:** Ensure Redis is running on `localhost:6379` or update `REDIS_URL` in `server/.env` to a reachable Redis instance.
- **`Invalid environment configuration` on startup:** Check `server/.env` against `server/.env.example`; `MONGODB_URI`, `REDIS_URL`, and a 32+ character `JWT_SECRET` are required.
- **`Route ... not found` or API errors from frontend:** Confirm the backend is running on port `5000` (matching `client/vite.config.ts` proxy) or set `VITE_API_URL` in `client/.env`.

---

## Documentation Index

- [Architecture Guide](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Security Overview](docs/SECURITY.md)
- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Learning Guide](docs/LEARNING_GUIDE.md)
- [Interview Questions](docs/INTERVIEW_QUESTIONS.md)


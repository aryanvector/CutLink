# CutLink Architecture

## 1. High-Level System Architecture

CutLink separates concerns into a React SPA (`client/`) and a TypeScript Express API + Redirect server (`server/`), backed by MongoDB for durable storage and Redis for low-latency caching and BullMQ background job queueing.

```text
Browser / Client
   │
   ├──► React SPA (Vite / Static) ──► /api/v1/* (Auth, Links, Analytics)
   │                                        │
   └──► GET /:shortCode ────────────────────┼──► Express Server
                                            │       ├──► Redis (cutlink:link:<shortCode>)
                                            │       ├──► MongoDB (User, Link, ClickEvent)
                                            │       └──► BullMQ Queue (cutlink-clicks)
                                            │                 │
                                            └─────────────────┴──► ClickWorker ──► MongoDB
```

---

## 2. Frontend Architecture (`client/src/`)

- **Routing (`App.tsx`):**
  - `/` → `HomePage` (public URL shortener; never redirects to login).
  - `/login` → `LoginPage` (public-only; redirects authenticated users to `/dashboard`).
  - `/dashboard`, `/links`, `/links/:id/analytics` → Protected by `ProtectedRoute` inside `Layout`.
  - All page components are lazy-loaded with `React.lazy()` and `<Suspense>` to keep the initial bundle small while splitting Recharts into authenticated chunks.
- **State & Auth (`context/AuthContext.tsx`):**
  - Stores the JWT in `localStorage` (`cutlink_token`) and validates it on startup via `GET /api/v1/auth/me`.
  - Guest recent-link history on `/` is persisted locally in `localStorage` (`cutlink_guest_links`, up to 10 items).
- **Service Layer (`services/`):**
  - `api.ts` configures an Axios instance (`baseURL: import.meta.env.VITE_API_URL || '/api/v1'`), attaches `Authorization: Bearer <token>` on requests, and clears stale tokens on non-credential `401` responses.

---

## 3. Backend Architecture (`server/src/`)

- **Startup & Shutdown (`server.ts`):**
  - `env.ts` validates environment variables with Zod before any database connection is opened.
  - Connects MongoDB (`db.ts`) and Redis (`redis.ts`), starts the BullMQ `ClickWorker`, and listens on `env.PORT`.
  - Handles `SIGINT` and `SIGTERM` by closing the HTTP server, BullMQ worker, BullMQ queue, MongoDB, and Redis with a 10-second force-exit safeguard.
- **Express Pipeline (`app.ts`):**
  1. `helmet()` security headers
  2. `cors()` configured from `CORS_ORIGIN`
  3. `express.json({ limit: '10kb' })` and `cookieParser()`
  4. API routes (`/api/v1/health`, `/api/v1/auth`, `/api/v1/links`, `/api/v1/analytics`)
  5. Public redirect route (`/:shortCode`)
  6. `notFoundHandler` (404) and centralized `errorHandler`

---

## 4. Redis Caching Strategy (`utils/linkCache.ts`)

- **Key Format:** `cutlink:link:<shortCode>`
- **Cached Payload:** JSON string containing `{ linkId, userId, originalUrl, expiresAt }`.
- **TTL Calculation:** Default TTL is **3600 seconds (1 hour)**. If `expiresAt` is set, TTL is clamped to `Math.min(3600, secondsUntilExpiry)`.
- **Never Cached:** Nonexistent, inactive (`status: 'inactive'`), or already-expired links are never written to Redis.
- **Invalidation:** `PATCH /api/v1/links/:id` (URL edits, status changes, expiration changes) and `DELETE /api/v1/links/:id` call `invalidateLinkCache(shortCode)` (`DEL`).
- **Resilience:** All Redis cache reads, writes, and deletes are wrapped in `try/catch` and check `isRedisReady()`. If Redis fails, redirects fall back to MongoDB.

---

## 5. Redirect Lifecycle (`GET /:shortCode`)

1. Validate `shortCode` against `/^[a-zA-Z0-9_-]{3,32}$/` (invalid patterns return `404` immediately).
2. Check Redis (`getCachedLink`).
   - On **cache hit**: verify `expiresAt` is not in the past (invalidate and return `404` if expired), enqueue click tracking asynchronously, and respond with `302` to `originalUrl`.
3. On **cache miss** (or Redis failure): query `Link.findOne({ shortCode })` in MongoDB.
   - Return `404` if missing, `status !== 'active'`, or expired.
   - Cache the active mapping in Redis (`setCachedLink`), enqueue click tracking asynchronously, and respond with `302` to `originalUrl`.

---

## 6. BullMQ Click-Processing Workflow

1. **Non-blocking Enqueue (`redirect.ts` + `queues/clickQueue.ts`):**
   - Resolves an anonymous first-party cookie `cutlink_vid` (UUIDv4, `httpOnly`, `sameSite: 'lax'`, 1-year `maxAge`).
   - Extracts referrer hostname (or `'Direct'`) and raw `User-Agent`.
   - Calls `void enqueueClickEvent(...)` with `enableOfflineQueue: false` so Redis/queue errors never block or delay the HTTP `302` response.
2. **Background Worker (`workers/clickWorker.ts`):**
   - Processes jobs from `cutlink-clicks` (concurrency `10`, up to `3` attempts with exponential backoff starting at `1000ms`).
   - Parses `User-Agent` via `ua-parser-js` into `{ browser, os, device }`.
   - Inserts a `ClickEvent` document in MongoDB and atomically increments `Link.clicks` via `$inc: { clicks: 1 }`.

---

## 7. Authentication & Guest Flow

- **Guest Users:** Can `POST /api/v1/links` without an `Authorization` header (`optionalAuth` middleware). Links are stored with `userId: null`, subject to `publicLinkRateLimiter` (30 requests / 15 min per IP), and cannot be viewed, edited, or deleted via `/api/v1/links/:id`.
- **Authenticated Users:** Register or log in to receive a JWT (`sub: user.id`, `email`). Passing `Authorization: Bearer <token>` associates newly created links with `userId` and unlocks `/dashboard`, `/links`, and `/analytics` endpoints scoped to their own data.


# CutLink — Learning Guide

This guide walks through how CutLink works end-to-end and highlights the reasoning behind its key implementation choices.

---

## 1. How a Short Link Is Created

1. The user submits a URL on `/` (`HomePage.tsx`) or in `CreateLinkModal.tsx`.
2. `linksService.ts` sends `POST /api/v1/links` with the Axios client (`services/api.ts`). If the user is logged in, the request interceptor attaches `Authorization: Bearer <token>`.
3. On the backend (`routes/links.ts`):
   - `optionalAuth` checks for a `Bearer` token without blocking guest users.
   - `publicLinkRateLimiter` throttles unauthenticated requests (skipping logged-in users).
   - Zod validates `originalUrl`, optional `customAlias`, and optional future `expiresAt`.
   - `assertSafeDestinationHost()` resolves the domain via DNS and blocks private/loopback/reserved IPs.
   - If no custom alias is given, `generateShortCode()` picks 7 random Base62 characters (`crypto.randomInt`) and retries up to 5 times if MongoDB raises a `11000` duplicate key error.

---

## 2. How a Redirect Works (`GET /:shortCode`)

1. `redirect.ts` validates that `shortCode` matches `/^[a-zA-Z0-9_-]{3,32}$/` so invalid paths (like `/favicon.ico`) return `404` immediately without touching Redis or MongoDB.
2. `getCachedLink()` checks Redis (`cutlink:link:<shortCode>`).
   - On a **cache hit**, `redirect.ts` verifies `expiresAt` hasn't passed, triggers `trackClickAsync()`, and sends `302 Found`.
   - On a **cache miss** (or if Redis is down), it queries `Link.findOne({ shortCode })` in MongoDB, verifies `status === 'active'` and expiration, caches the active link (`setCachedLink`), triggers `trackClickAsync()`, and sends `302 Found`.
3. Whenever a user edits, deactivates, or deletes a link via `PATCH` or `DELETE`, `invalidateLinkCache(link.shortCode)` deletes the Redis key so stale redirects never happen.

---

## 3. How Asynchronous Analytics Work

1. `resolveVisitorId()` reads the `cutlink_vid` cookie; if missing, it generates a UUIDv4 and sets the cookie for 1 year.
2. `trackClickAsync()` calls `void enqueueClickEvent(...)` **without `await`**, so the HTTP response is sent immediately.
3. `clickWorker.ts` picks up jobs from the `cutlink-clicks` BullMQ queue, parses `User-Agent` with `ua-parser-js`, creates a `ClickEvent` document, and increments `Link.clicks` atomically with `$inc`.
4. When the user opens `/dashboard` or `/links/:id/analytics`, `analyticsQueries.ts` runs a single MongoDB `$facet` aggregation pipeline to compute total clicks, unique visitors (`$addToSet` + `$size`), daily trends, referrers, devices, browsers, and OS.

---

## 4. Reading the Codebase in Order

1. `server/src/config/env.ts` → how environment variables are validated at boot.
2. `server/src/app.ts` & `server/src/server.ts` → middleware order and graceful shutdown.
3. `server/src/models/` → `User`, `Link`, `ClickEvent` schemas and indexes.
4. `server/src/routes/` → `auth.ts`, `links.ts`, `redirect.ts`, `analytics.ts`.
5. `client/src/App.tsx` & `client/src/context/AuthContext.tsx` → routing and auth persistence.
6. `client/src/pages/` → `HomePage.tsx` (guest + shortener), `DashboardPage.tsx`, `LinksPage.tsx`, `LinkAnalyticsPage.tsx`.


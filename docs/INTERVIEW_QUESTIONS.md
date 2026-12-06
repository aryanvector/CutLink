# CutLink — Technical Interview Questions (28 Questions)

## Node.js, Express & TypeScript

**1. Why does CutLink validate environment variables with Zod at startup (`env.ts`) instead of reading `process.env` directly across files?**
Validating at startup with Zod provides fail-fast behavior with clear field-level error messages and gives the rest of the codebase a strongly typed `env` object.

**2. How does Express 4 handle errors thrown in `async` route handlers?**
Express 4 does not automatically catch rejected promises in `async` handlers. Every async route in CutLink wraps its logic in `try/catch` and passes errors to `next(err)` so the centralized `errorHandler` processes them.

**3. Why is the `redirectRouter` (`GET /:shortCode`) mounted after `/api/v1/*` routes and before `notFoundHandler`?**
Because `/:shortCode` is a wildcard single-segment route. Mounting `/api/v1/health`, `/api/v1/auth`, `/api/v1/links`, and `/api/v1/analytics` first ensures API routes are matched before short-code lookups, and anything unmatched falls through to `notFoundHandler` (`404`).

**4. What happens during graceful shutdown in `server.ts`?**
On `SIGINT` or `SIGTERM`, the server stops accepting new HTTP connections (`server.close`), closes the BullMQ worker and queue, disconnects Mongoose and Redis, and sets a 10-second `unref()` timeout to force-exit if cleanup hangs.

---

## URL Shortening & MongoDB

**5. Why use Base62 (`0-9a-zA-Z`) with 7 characters for short codes?**
Base62 is URL-safe without percent-encoding and yields `62^7 ≈ 3.52 trillion` combinations in a compact 7-character string.

**6. Why use `crypto.randomInt()` instead of `Math.random()` for short-code generation?**
`crypto.randomInt()` uses a cryptographically secure PRNG and avoids modulo bias, making short codes unpredictable and uniformly distributed.

**7. How does CutLink handle short-code collisions without locking?**
`Link.shortCode` has a MongoDB `unique: true` index. On `Link.create()`, if MongoDB throws duplicate key error `11000`, auto-generated codes retry up to 5 times, while custom aliases immediately return `409 Conflict`.

**8. Why is `userId` denormalized onto `ClickEvent` when `Link` already has `userId`?**
Denormalizing `userId` onto `ClickEvent` lets `/api/v1/analytics/overview` and `/recent` filter directly via an indexed `{ userId: 1, clickedAt: -1 }` `$match` stage instead of performing expensive `$lookup` joins across all clicks.

**9. How does MongoDB's `$facet` stage improve analytics performance?**
`$facet` runs multiple aggregation sub-pipelines (`summary`, `clicksOverTime`, `referrers`, `devices`, `browsers`, `operatingSystems`) in a single collection scan after `$match`, avoiding 6 separate database roundtrips.

**10. How are unique visitors calculated in MongoDB?**
In the `summary` facet, `$addToSet: '$visitorId'` collects distinct visitor IDs per match group, and `$size: '$visitors'` counts them.

**11. Why does `Link` have a compound index `{ userId: 1, createdAt: -1 }`?**
`GET /api/v1/links` filters by `userId` and sorts by `createdAt: -1` for pagination. A compound index satisfies both the filter and sort order without an in-memory sort.

---

## Redis Caching & BullMQ

**12. Why does `linkCache.ts` clamp Redis TTL to `expiresAt`?**
If a link expires in 45 seconds, caching it with the default 3600-second TTL would keep serving it from Redis after expiration. Clamping TTL to `Math.min(3600, secondsUntilExpiry)` ensures Redis evicts it on time (and `redirect.ts` also checks `expiresAt` on cache hits).

**13. Why are inactive or expired links never cached in Redis?**
Caching unavailable links would waste Redis memory and require extra invalidation logic when a link is re-activated.

**14. How does CutLink keep redirects working if Redis goes down?**
`getCachedLink`, `setCachedLink`, and `invalidateLinkCache` check `isRedisReady()` and catch all Redis errors, falling back to MongoDB. In `clickQueue.ts`, `enableOfflineQueue: false` ensures `clickQueue.add()` fails fast instead of hanging the redirect.

**15. Why does CutLink use BullMQ instead of `await ClickEvent.create(...)` inside `GET /:shortCode`?**
Decoupling click persistence via BullMQ keeps the `302` redirect fast and resilient: MongoDB write spikes or transient errors don't slow down redirects, and BullMQ automatically retries failed jobs (3 attempts with exponential backoff).

**16. Why does BullMQ use `ioredis` with `maxRetriesPerRequest: null` on the Worker?**
BullMQ Workers use blocking Redis commands (`BZPOPMIN`) that can wait indefinitely; `maxRetriesPerRequest: null` prevents `ioredis` from throwing timeout errors on long-lived blocking connections.

**17. How are `Link.clicks` updates kept race-free when concurrency is 10?**
`clickWorker.ts` uses MongoDB's atomic `Link.updateOne({ _id: linkId }, { $inc: { clicks: 1 } })` instead of reading, incrementing in JS, and saving.

---

## Authentication & Security

**18. Why is `passwordHash` marked `select: false` in `User.ts`?**
It ensures `User.findById()` or `User.findOne()` never accidentally returns the bcrypt hash unless explicitly requested with `.select('+passwordHash')` during login.

**19. Why does `POST /api/v1/links` use `optionalAuth` instead of `requireAuth`?**
Guest users on `/` can shorten URLs without logging in (`userId: null`), while logged-in users automatically associate created links with their account (`req.user.id`).

**20. Why does `optionalAuth` return `401` if a malformed or expired `Bearer` token is sent?**
If a client sends an `Authorization: Bearer ...` header, it expects authenticated behavior; silently falling back to a guest link on an expired token would hide auth bugs and misattribute links.

**21. How does `findOwnedLink` protect guest links (`userId: null`)?**
`if (!link.userId || link.userId.toString() !== userId)` throws `403`, ensuring no authenticated user can view, edit, or delete guest-created links.

**22. Why is literal IP checking alone insufficient for SSRF protection?**
An attacker can register a domain (like `localtest.me`) that resolves via DNS to `127.0.0.1` or `169.254.169.254`. `assertSafeDestinationHost()` runs `dns.lookup(host, { all: true })` to inspect both IPv4 and IPv6 DNS records.

**23. Why shouldn't `express-rate-limit` trust `X-Forwarded-For` without configuration?**
Clients can spoof `X-Forwarded-For` headers to bypass IP-based rate limits unless Express's `trust proxy` setting is explicitly configured for a known reverse proxy.

**24. Why does CutLink use a first-party `httpOnly` cookie (`cutlink_vid`) for visitor tracking?**
An `httpOnly`, `sameSite: 'lax'` UUID cookie identifies returning visitors across redirects without collecting IP addresses or personal data, and cannot be read by client-side JavaScript.

---

## React, Vite & Frontend

**25. How does the Vite dev proxy simplify local full-stack development?**
`vite.config.ts` proxies `/api` to `http://localhost:5000`, so the React app can call `/api/v1/...` on the same origin (`localhost:3000`) without CORS issues during development.

**26. How does `React.lazy()` improve initial page load performance?**
Static imports bundle Recharts (~400 kB) into the main entry chunk. Lazy-loading pages splits Recharts into an async chunk loaded only on `/dashboard` and `/links/:id/analytics`, shrinking the main bundle for `/` and `/login`.

**27. Why does the Axios response interceptor skip clearing the token on `401` from `/auth/login` or `/auth/register`?**
A `401` on `/auth/login` means wrong credentials (handled inline by the form), whereas a `401` on protected endpoints means the stored JWT is invalid or expired and should log the user out.

**28. How does guest recent-link history persist across browser refreshes without a backend session?**
`HomePage.tsx` stores up to 10 recently shortened `LinkItem` objects in `localStorage` under `cutlink_guest_links` and initializes state from it on mount.


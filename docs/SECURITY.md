# CutLink Security Overview

## 1. Authentication & Password Handling
- **Password Hashing:** Passwords are hashed using `bcrypt` with `12` salt rounds (`BCRYPT_SALT_ROUNDS = 12`). Plain-text passwords are never stored or logged.
- **Response Protection:** `User.passwordHash` has `select: false` on the Mongoose schema, a `toJSON` transform that strips `passwordHash`, and explicit response formatting in `routes/auth.ts`.
- **JWT Verification:** Tokens are signed with `env.JWT_SECRET` (enforced minimum 32 characters via Zod) and verified in `requireAuth` / `optionalAuth`. Expired (`TokenExpiredError`) and malformed (`JsonWebTokenError`) tokens return `401 Unauthorized`.

---

## 2. Authorization & Ownership Isolation
- All link management (`GET/PATCH/DELETE /api/v1/links*`) and analytics (`/api/v1/analytics*`) routes require `requireAuth`.
- `findOwnedLink` verifies `link.userId` is non-null and matches `req.user.id`, returning `403 Forbidden` otherwise. This prevents authenticated users from viewing, editing, or deleting either other users' links or guest-created links (`userId: null`).

---

## 3. Rate Limiting
- **Auth Endpoints (`/api/v1/auth/register`, `/api/v1/auth/login`):** `authRateLimiter` allows `20` requests per `15`-minute window per IP.
- **Public Link Creation (`POST /api/v1/links`):** `publicLinkRateLimiter` allows `30` requests per `15`-minute window per IP for unauthenticated requests (`skip: (req) => Boolean(req.user)`).

---

## 4. URL Validation & SSRF Protection
Implemented in [urlValidator.ts](file:///e:/CutLink/server/src/utils/urlValidator.ts):
- **Scheme Allowlist:** Only `http:` and `https:` are permitted (blocking `javascript:`, `data:`, `file:`, `ftp:`, etc.).
- **Embedded Credentials:** URLs containing `username` or `password` are rejected.
- **Literal IP & Hostname Blocking:** Rejects `localhost`, `*.localhost`, `*.local`, `*.internal`, loopback (`127.0.0.0/8`, `::1`), private RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), CGNAT (`100.64.0.0/10`), link-local/cloud metadata (`169.254.0.0/16`, `fe80::/10`), unique-local IPv6 (`fc00::/7`), multicast/reserved IPv4 & IPv6 (`224.0.0.0/4`+, `ff00::/8`), and IPv4-mapped IPv6 (`::ffff:...`).
- **DNS Resolution Check (`assertSafeDestinationHost`):** On `POST /api/v1/links` and `PATCH /api/v1/links/:id`, resolves the destination hostname (`dns.promises.lookup(host, { all: true })`) and rejects the URL if resolution fails or any returned IPv4/IPv6 address is private, loopback, or reserved.

---

## 5. HTTP Headers, CORS & Privacy
- **Helmet:** Applied globally for standard security headers.
- **CORS:** Restricted to `CORS_ORIGIN`; `credentials: true` is disabled if `CORS_ORIGIN === '*'`.
- **JSON Body Limit:** `express.json({ limit: '10kb' })`.
- **Privacy-First Analytics:** Uses a first-party anonymous UUID cookie (`cutlink_vid`, `httpOnly`, `sameSite: 'lax'`, `secure` in production) and does not trust `X-Forwarded-For` or store visitor IP addresses.

---

## 6. Known Security Limitations
1. **DNS Rebinding Window:** DNS is validated at link creation/update time rather than at `GET /:shortCode` redirect time (to avoid adding outbound DNS latency on redirects).
2. **In-Memory Rate Limiter:** `express-rate-limit` uses its default per-process memory store; multi-instance deployments should configure a shared Redis store.
3. **Client Token Storage:** The frontend stores the JWT in `localStorage` (`cutlink_token`), which is convenient for SPA development but vulnerable to XSS if untrusted scripts were ever executed.
4. **No Password Reset / Email Verification:** Intentionally omitted for this scope.

---

## 7. Educational Project and Abuse Disclaimer

CutLink is an educational project. URL shorteners can be abused for phishing, malware and spam. Anyone who deploys it publicly is responsible for abuse protection, rate limiting, malicious-link checks, and legal compliance. Provided as-is.

---

## 8. Privacy and Cookie Note

CutLink sets a first-party cookie (`cutlink_vid`) to count unique visitors, and stores browser, OS, device and referrer hostname per click. It does not store IP addresses or location. If you deploy it with real users, you are responsible for privacy law compliance and for telling your users about the cookie.


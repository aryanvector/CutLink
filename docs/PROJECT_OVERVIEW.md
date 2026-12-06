# CutLink — Project Overview

## 1. Problem Statement
Standard URLs are often long, hard to share, and provide no visibility into link engagement. Meanwhile, many URL shorteners force users to create an account before shortening a single link, creating unnecessary friction for casual use while still needing persistence and analytics for power users.

---

## 2. Solution
**CutLink** provides a two-tier experience:
1. **Instant Guest Shortening (`/`):** Anyone can shorten a URL, pick a custom alias, set an optional expiration, and copy the result immediately—with recent links saved locally in the browser.
2. **Account Management & Analytics (`/dashboard`, `/links`):** Users who register or log in get persistent link management (edit, activate/deactivate, delete, pagination) and real-time click analytics (unique visitors, daily trends, referrers, devices, browsers, and OS).

---

## 3. Core Capabilities
- **7-character Base62 short codes** (`62^7 ≈ 3.52 trillion` combinations) with MongoDB unique-index collision retries.
- **Redis-cached HTTP 302 redirects** with 1-hour default TTL, expiration clamping, and automatic MongoDB fallback.
- **Non-blocking BullMQ click pipeline** so analytics persistence never slows down redirects.
- **SSRF-hardened URL validation** checking schemes, literal IPs, and DNS-resolved IPv4/IPv6 addresses.

---

## 4. Key Engineering Challenges & Trade-Offs

| Challenge | Decision & Trade-Off |
| --- | --- |
| **Fast redirects vs. rich analytics** | Writing `ClickEvent` documents synchronously would add latency to every `302` redirect. Instead, `redirect.ts` enqueues a BullMQ job without `await`ing it, trading strict synchronous write confirmation for sub-millisecond redirect overhead. |
| **Redis reliability** | If Redis is down, `linkCache.ts` catches errors and falls back to MongoDB, and `clickQueue.ts` sets `enableOfflineQueue: false` so redirects still succeed instead of hanging. |
| **Unique visitor tracking without PII** | Rather than storing IP addresses or fingerprinting users, CutLink sets an `httpOnly` first-party UUID cookie (`cutlink_vid`). This is privacy-friendly, though clearing cookies counts a returning user as a new visitor. |
| **Guest links vs. ownership** | `Link.userId` is nullable (`null` for guests). `findOwnedLink` explicitly requires a non-null `userId` matching `req.user.id`, ensuring no user can claim or modify guest links. |
| **Bundle size with Recharts** | Recharts is ~400 kB; route-level `React.lazy()` code splitting keeps the initial `/` and `/login` bundles small and loads Recharts only when needed. |


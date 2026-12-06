# CutLink API Documentation

Base URL (local): `http://localhost:5000`
API Prefix: `/api/v1`

All JSON error responses follow this format:

```json
{
  "success": false,
  "error": {
    "message": "Human-readable error message"
  }
}
```

Zod validation errors (`400`) also include an `error.details` array of `{ field, message }`.

---

## Health

### `GET /api/v1/health`
- **Auth:** Public
- **Responses:**
  - `200 OK` when MongoDB and Redis are connected:
    ```json
    {
      "success": true,
      "status": "ok",
      "timestamp": "2026-12-05T09:00:00.000Z",
      "uptime": 42.15,
      "services": { "mongodb": "connected", "redis": "connected" }
    }
    ```
  - `503 Service Unavailable` (`status: "degraded"`) if either service is disconnected.

---

## Authentication

### `POST /api/v1/auth/register`
- **Auth:** Public (rate-limited: 20 req / 15 min per IP)
- **Request Body:**
  ```json
  {
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Responses:**
  - `201 Created` → `{ "success": true, "data": { "user": { "id", "name", "email", "createdAt", "updatedAt" }, "token": "<jwt>" } }`
  - `400 Bad Request` — Validation failure
  - `409 Conflict` — Email is already registered
  - `429 Too Many Requests` — Rate limit exceeded

### `POST /api/v1/auth/login`
- **Auth:** Public (rate-limited: 20 req / 15 min per IP)
- **Request Body:**
  ```json
  {
    "email": "alex@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Responses:**
  - `200 OK` → `{ "success": true, "data": { "user": { ... }, "token": "<jwt>" } }`
  - `401 Unauthorized` — Invalid email or password
  - `429 Too Many Requests` — Rate limit exceeded

### `GET /api/v1/auth/me`
- **Auth:** Required (`Authorization: Bearer <token>`)
- **Responses:**
  - `200 OK` → `{ "success": true, "data": { "user": { ... } } }`
  - `401 Unauthorized` — Missing, invalid, or expired token

---

## Links

### `POST /api/v1/links`
- **Auth:** Optional (`optionalAuth`). Guest requests are rate-limited (30 req / 15 min per IP); authenticated requests associate the link with `req.user.id`.
- **Request Body:**
  ```json
  {
    "originalUrl": "https://example.com/launch",
    "customAlias": "launch-26",
    "expiresAt": "2027-01-01T00:00:00.000Z"
  }
  ```
  - `customAlias` (optional): `3–32` chars matching `^[a-zA-Z0-9_-]{3,32}$`
  - `expiresAt` (optional): ISO datetime in the future
- **Responses:**
  - `201 Created` → `{ "success": true, "data": { "link": { "id", "userId", "originalUrl", "shortCode", "shortUrl", "clicks", "status", "expiresAt", "createdAt", "updatedAt" } } }`
  - `400 Bad Request` — Invalid/unsafe URL (non-HTTP/HTTPS, private/loopback IP, DNS failure) or past expiration
  - `409 Conflict` — Custom alias already in use

### `GET /api/v1/links`
- **Auth:** Required
- **Query Params:** `page` (default `1`), `limit` (default `10`, max `100`), `status` (`active` | `inactive`, optional)
- **Responses:**
  - `200 OK` → `{ "success": true, "data": { "links": [...], "pagination": { "page", "limit", "total", "totalPages" } } }`

### `GET /api/v1/links/:id`
- **Auth:** Required (owner only)
- **Responses:** `200 OK` | `400` (invalid ID) | `403` (not owner) | `404` (not found)

### `PATCH /api/v1/links/:id`
- **Auth:** Required (owner only). Invalidates Redis cache on success.
- **Request Body** (at least one field required):
  ```json
  {
    "originalUrl": "https://example.com/updated",
    "status": "inactive",
    "expiresAt": null
  }
  ```
- **Responses:** `200 OK` | `400` | `403` | `404`

### `DELETE /api/v1/links/:id`
- **Auth:** Required (owner only). Invalidates Redis cache on success.
- **Responses:** `200 OK` (`{ "success": true, "data": { "message": "Link deleted successfully" } }`) | `400` | `403` | `404`

---

## Analytics

### `GET /api/v1/links/:id/analytics`
- **Auth:** Required (owner only)
- **Query Params:** `days` (`1–365`, default `30`)
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "days": 30,
      "link": { ... },
      "totalClicks": 12,
      "uniqueVisitors": 8,
      "clicksOverTime": [{ "date": "2026-12-05", "clicks": 12 }],
      "referrers": [{ "referrer": "google.com", "clicks": 7 }],
      "devices": [{ "device": "desktop", "clicks": 9 }],
      "browsers": [{ "browser": "Chrome", "clicks": 8 }],
      "operatingSystems": [{ "os": "Windows", "clicks": 7 }]
    }
  }
  ```

### `GET /api/v1/analytics/overview`
- **Auth:** Required
- **Query Params:** `days` (`1–365`, default `30`)
- **Response (`200 OK`):** `{ "success": true, "data": { "days", "totalLinks", "activeLinks", "totalClicks", "uniqueVisitors", "clicksOverTime", "referrers", "devices", "browsers", "operatingSystems" } }`

### `GET /api/v1/analytics/top-links`
- **Auth:** Required
- **Query Params:** `days` (`1–365`, default `30`), `limit` (`1–50`, default `10`)
- **Response (`200 OK`):** `{ "success": true, "data": { "days", "links": [{ "linkId", "shortCode", "shortUrl", "originalUrl", "status", "totalClicks", "uniqueVisitors" }] } }`

### `GET /api/v1/analytics/recent`
- **Auth:** Required
- **Query Params:** `limit` (`1–100`, default `20`)
- **Response (`200 OK`):** `{ "success": true, "data": { "events": [{ "id", "linkId", "shortCode", "originalUrl", "visitorId", "referrer", "browser", "os", "device", "clickedAt" }] } }`

---

## Public Redirection

### `GET /:shortCode`
- **Auth:** Public
- **Responses:**
  - `302 Found` with `Location: <originalUrl>` and anonymous `cutlink_vid` cookie (if not already set)
  - `404 Not Found` for invalid, missing, inactive, or expired short codes


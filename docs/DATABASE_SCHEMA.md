# CutLink Database Schema

CutLink uses MongoDB with Mongoose (`server/src/models/`).

---

## 1. `User` (`users` collection)

Defined in [User.ts](file:///e:/CutLink/server/src/models/User.ts).

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated primary key |
| `name` | `String` | Required, trimmed |
| `email` | `String` | Required, `unique: true`, `lowercase: true`, trimmed |
| `passwordHash` | `String` | Required, `select: false` (excluded from queries & `toJSON`) |
| `createdAt` | `Date` | Auto-managed via `timestamps: true` |
| `updatedAt` | `Date` | Auto-managed via `timestamps: true` |

**Indexes:**
- `{ email: 1 }` (`unique: true`)

---

## 2. `Link` (`links` collection)

Defined in [Link.ts](file:///e:/CutLink/server/src/models/Link.ts).

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated primary key |
| `userId` | `ObjectId` (ref `User`) | Optional (`default: null` for guest links), indexed |
| `originalUrl` | `String` | Required, trimmed |
| `shortCode` | `String` | Required, `unique: true`, trimmed (case-sensitive Base62 or custom alias) |
| `clicks` | `Number` | Default `0`, min `0` |
| `status` | `String` | Enum `['active', 'inactive']`, default `'active'` |
| `expiresAt` | `Date` | Optional, default `null` |
| `createdAt` | `Date` | Auto-managed via `timestamps: true` |
| `updatedAt` | `Date` | Auto-managed via `timestamps: true` |

**Indexes:**
- `{ shortCode: 1 }` (`unique: true`) — fast redirect lookup and collision detection
- `{ userId: 1 }`
- `{ userId: 1, createdAt: -1 }` — fast paginated user link listing
- `{ expiresAt: 1 }`

---

## 3. `ClickEvent` (`clickevents` collection)

Defined in [ClickEvent.ts](file:///e:/CutLink/server/src/models/ClickEvent.ts).

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated primary key |
| `linkId` | `ObjectId` (ref `Link`) | Required |
| `userId` | `ObjectId` (ref `User`) | Optional (`default: null` for guest link clicks) |
| `visitorId` | `String` | Required, trimmed (anonymous UUID from `cutlink_vid` cookie) |
| `referrer` | `String` | Default `'Direct'`, trimmed |
| `browser` | `String` | Default `'Unknown'`, trimmed |
| `os` | `String` | Default `'Unknown'`, trimmed |
| `device` | `String` | Enum `['desktop', 'mobile', 'tablet', 'bot', 'other']`, default `'other'` |
| `clickedAt` | `Date` | Required, default `Date.now` |

**Indexes:**
- `{ linkId: 1, clickedAt: -1 }` — per-link time-series analytics
- `{ userId: 1, clickedAt: -1 }` — user overview and recent activity
- `{ linkId: 1, visitorId: 1 }` — per-link unique visitor aggregation
- `{ userId: 1, visitorId: 1 }` — account-wide unique visitor aggregation

---

## Relationships

- `User (1) ──< Link (many)` via `Link.userId` (`null` for guest-created links)
- `Link (1) ──< ClickEvent (many)` via `ClickEvent.linkId`
- `User (1) ──< ClickEvent (many)` via `ClickEvent.userId` (denormalized for fast `$match` without `$lookup`)


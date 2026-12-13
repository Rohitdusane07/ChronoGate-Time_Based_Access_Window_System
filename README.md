# ChronoGate — Smart Time-Based Access Control

## Project Overview

**ChronoGate** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) application built for **time-windowed access control**. Instead of granting permanent permissions, administrators assign exact start and end time windows to users for protected resources.

Every resource request is evaluated strictly on the **Express backend** against **current server time** and live **MongoDB state**:

```text
Access Granted iff:
  User is authenticated (valid JWT HTTP-only cookie)
  AND User accountStatus === "ACTIVE"
  AND AccessWindow exists for the user
  AND AccessWindow status !== "REVOKED"
  AND startTime <= currentServerTime < endTime
```

Key capabilities include:
- **Server-Time Enforcement**: Supports `UPCOMING`, `ACTIVE`, `EXPIRED`, and `REVOKED` window statuses (`REVOKED` overrides all other statuses).
- **Instant Access Revocation**: Revoking a window immediately blocks subsequent protected resource requests—even if the user holds a valid JWT.
- **Real-Time Synchronization**: Server-Sent Events (`/api/events`) push window assignments, edits, revocations, user status updates, and access attempts across connected clients without manual page refreshes.
- **Auditability**: Every login, registration, access attempt, and window modification is persisted in `AccessLog` and `RequestHistory`.
- **Dual Theme Cybersecurity UI**: Midnight-blue (`#020617`) Dark Cybersecurity theme and Light SaaS theme toggle.

---

## Tech Stack Used

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 7, React Router DOM, Recharts, Lucide React, CSS3 (Glassmorphism, Conic-Gradient Neon Borders) |
| **Backend** | Node.js, Express.js, Mongoose, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`, `helmet`, `express-validator`, `express-rate-limit`, `dotenv` |
| **Database** | MongoDB |
| **Real-Time** | Server-Sent Events (SSE) + Server-Synced Countdown Hook |

---

## User Roles and Permissions

ChronoGate enforces Role-Based Access Control (RBAC) on both backend routes and frontend navigation. Public registration always assigns the **`USER`** role—users cannot self-register as **`ADMIN`**.

| Capability | `USER` | `ADMIN` |
|---|---|---|
| Register account (`POST /api/auth/register`) | Yes (assigned `USER` role) | No public signup |
| Sign in & persist JWT HTTP-only cookie session | Yes (email or username) | Yes (`Admin` username or email) |
| View own dashboard, access status & live countdown | Yes | Yes |
| Access protected resources during active window | Yes (server-validated) | Yes (if assigned active window) |
| View own access windows, logs & request history | Yes (own records only) | Yes (all users' records) |
| Update own display name & avatar | Yes (cannot change role/status) | Yes |
| View all registered users & manage account status | **No (403 Forbidden)** | Yes |
| Create, edit, revoke, or delete access windows | **No (403 Forbidden)** | Yes |
| View Admin Dashboard analytics & global audit logs | **No (403 Forbidden)** | Yes |

---

## API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new `USER` account (`bcryptjs` hashed password) |
| `POST` | `/api/auth/login` | Public | Sign in via username or email, sets HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public / Auth | Clears JWT cookie and records logout event |
| `GET` | `/api/auth/me` | Authenticated | Returns current user from MongoDB and `serverTime` |

### Users (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users` | `ADMIN` | List all users with search, role, and access status filters |
| `GET` | `/api/users/:id` | `ADMIN` or Self | Get user profile and assigned access windows |
| `PATCH` | `/api/users/:id` | `ADMIN` or Self | Update profile (`USER` restricted to own name/avatar/phone/department) |
| `PATCH` | `/api/users/:id/status` | `ADMIN` | Activate, suspend, or deactivate a user account |

### Access Windows (`/api/access`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/access` | `ADMIN` | Assign a new access window and log history + notification |
| `GET` | `/api/access` | `ADMIN` | List all access windows with live server-computed status |
| `GET` | `/api/access/my` | Authenticated | List current user's assigned windows and primary window |
| `GET` | `/api/access/status` | Authenticated | Evaluate current user's live server-time access status |
| `GET` | `/api/access/:id` | `ADMIN` or Owner | Get details for a specific access window |
| `PUT` | `/api/access/:id` | `ADMIN` | Update window times, user, or description (logs `RequestHistory`) |
| `PATCH` | `/api/access/:id/revoke` | `ADMIN` | Immediately revoke access (`REVOKED`), log, and notify user |
| `DELETE` | `/api/access/:id` | `ADMIN` | Delete an access window and record `RequestHistory` |

### Protected Resources (`/api/resources`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/resources` | Authenticated | List protected resources and current access status |
| `GET` | `/api/resources/:id` | Authenticated | Server-enforced access check (`200 GRANTED` or `403 DENIED/REVOKED`) + logs attempt |

### Logs, History, Dashboards, Notifications & Real-Time
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/logs` | `ADMIN` | List all audit logs (supports search, status, and date filters) |
| `GET` | `/api/logs/my` | Authenticated | List current user's own access logs |
| `GET` | `/api/history` | Authenticated | `ADMIN`: all window changes; `USER`: own window changes |
| `GET` | `/api/history/:userId` | `ADMIN` or Self | Get window modification history for a specific user |
| `GET` | `/api/dashboard/admin` | `ADMIN` | Aggregated user/window/attempt counts, 7-day charts, recent events |
| `GET` | `/api/dashboard/user` | Authenticated | User profile, active window, remaining time, session/failure stats |
| `GET` | `/api/notifications` | Authenticated | List current user's notifications |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark a notification as read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Mark all notifications for the current user as read |
| `GET` | `/api/events` | Authenticated | Server-Sent Events (SSE) stream for instant UI updates |
| `GET` | `/api/health` | Public | Backend health check and current `serverTime` |

---

## Database Schema / Collections

All data persists in MongoDB via Mongoose schemas (`backend/src/models/`):

### 1. `users` ([User.js](backend/src/models/User.js))
| Field | Type | Notes |
|---|---|---|
| `fullName` | `String` | Required, trimmed (2–100 chars) |
| `username` | `String` | Optional, unique, sparse (used by `Admin`) |
| `email` | `String` | Required, unique, lowercase |
| `password` | `String` | Required, `bcryptjs` hashed (`select: false`) |
| `role` | `String` | Enum: `USER`, `ADMIN` (default `USER`) |
| `accountStatus` | `String` | Enum: `ACTIVE`, `SUSPENDED`, `INACTIVE` (default `ACTIVE`) |
| `department`, `phone` | `String` | Optional profile metadata |
| `avatar`, `avatarColor` | `String` | Profile image data URL / avatar color |
| `createdAt`, `updatedAt` | `Date` | Mongoose timestamps |

### 2. `accesswindows` ([AccessWindow.js](backend/src/models/AccessWindow.js))
| Field | Type | Notes |
|---|---|---|
| `user` | `ObjectId` | Ref `User` (indexed) |
| `startTime` | `Date` | Window opening timestamp |
| `endTime` | `Date` | Window closing timestamp (strictly `>` `startTime`) |
| `status` | `String` | Enum: `UPCOMING`, `ACTIVE`, `EXPIRED`, `REVOKED` |
| `description` | `String` | Required reason/purpose |
| `createdBy` | `ObjectId` | Ref `User` (Admin who created it) |
| `revokedAt` | `Date` | Timestamp when revoked (if revoked) |
| `revokedBy` | `ObjectId` | Ref `User` (Admin who revoked it) |
| `revocationReason` | `String` | Reason for revocation |

### 3. `accesslogs` ([AccessLog.js](backend/src/models/AccessLog.js))
| Field | Type | Notes |
|---|---|---|
| `user` | `ObjectId` | Ref `User` (indexed) |
| `userName`, `userEmail` | `String` | Actor details snapshot |
| `resourceName` | `String` | Protected resource or subsystem name |
| `action` | `String` | e.g., `USER_LOGIN`, `ACCESS_GRANTED`, `ACCESS_DENIED`, `ACCESS_REVOKED`, `WINDOW_CREATED` |
| `status` | `String` | Enum: `GRANTED`, `DENIED`, `REVOKED` |
| `reason` | `String` | Exact server evaluation reason |
| `timestamp` | `Date` | Indexed event timestamp |
| `ipAddress` | `String` | Client IP address |

### 4. `requesthistories` ([RequestHistory.js](backend/src/models/RequestHistory.js))
| Field | Type | Notes |
|---|---|---|
| `user` | `ObjectId` | Ref `User` (target user) |
| `accessWindow` | `ObjectId` | Ref `AccessWindow` |
| `actionPerformed` | `String` | Enum: `CREATED`, `UPDATED`, `REVOKED`, `DELETED` |
| `previousValues` | `Mixed` | Snapshot before change |
| `newValues` | `Mixed` | Snapshot after change |
| `performedBy` | `ObjectId` | Ref `User` (Admin actor) |
| `timestamp` | `Date` | Indexed change timestamp |

### 5. `notifications` ([Notification.js](backend/src/models/Notification.js))
| Field | Type | Notes |
|---|---|---|
| `user` | `ObjectId` | Ref `User` (recipient) |
| `type` | `String` | Enum: `GRANTED`, `EXPIRING`, `EXPIRED`, `REVOKED`, `ASSIGNED` |
| `title`, `message` | `String` | Notification content |
| `read` | `Boolean` | Default `false` |
| `timestamp` | `Date` | Indexed creation timestamp |

---

## Steps to Run the Project Locally

### 1. Prerequisites
- **Node.js** (v18+)
- **MongoDB** running locally on `127.0.0.1:27017`

### 2. Clone the Repository
```powershell
git clone https://github.com/Rohitdusane07/ChronoGate-Time_Based_Access_Window_System.git
cd ChronoGate-Time_Based_Access_Window_System
```

### 3. Configure Backend Environment Variables
Copy `backend/.env.example` to `backend/.env` and update values:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/timegate
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
NODE_ENV=development
```

### 4. Install Dependencies
```powershell
cd backend
npm install

cd ../project
npm install
```

### 5. Start Backend and Frontend

**Option A — One-Click from VS Code:**
1. Open `ChronoGate` in VS Code.
2. Press `Ctrl + Shift + P` → **Tasks: Run Task** → **`ChronoGate: Start Full Stack`**.

**Option B — Two Terminals:**
- **Terminal 1 (Backend)**:
  ```powershell
  cd backend
  npm run dev
  ```
- **Terminal 2 (Frontend)**:
  ```powershell
  cd project
  npm run dev -- --host 127.0.0.1 --port 5173
  ```

### 6. Default Admin Account
On first startup against an empty database, the backend initializes the default administrator account (public registration creates `USER` accounts only):
- **Tab**: `Admin Login`
- **Username**: `Admin`
- **Password**: `Rohit123`

---

## Repository Branches

| Branch | Purpose |
|---|---|
| `main` | Complete merged full-stack application (Render & Vercel deploy source) |
| `feature/backend-core-models` | Express server, config, Mongoose models, auth/RBAC/validation middleware |
| `feature/auth-rbac` | JWT cookie auth, bcrypt hashing, user/admin login, public `USER`-only signup, route guards |
| `feature/access-window-engine` | Server-time window evaluation, instant revocation, live countdown, protected resources |
| `feature/realtime-audit-dashboards` | SSE (`/api/events`) real-time sync, Admin & User dashboards, logs, history, notifications |
| `feature/cybersecurity-ui-theme` | `#020617` midnight-blue & light themes, holographic shield centerpiece, 4-sided card border animation, LinkedIn footer |
| `chore/vscode-dev-setup` | Root `.gitignore`, `.vscode/tasks.json`, Vite proxy, `vercel.json`, and default Admin seed |

---

## Live Frontend and Backend Links

- **Live Frontend (Vercel)**: [https://chronogate-zeta.vercel.app](https://chronogate-zeta.vercel.app)
- **Live Backend API (Render)**: [https://chronogate-time-based-access-window.onrender.com](https://chronogate-time-based-access-window.onrender.com)
- **Live Backend Health Check**: [https://chronogate-time-based-access-window.onrender.com/api/health](https://chronogate-time-based-access-window.onrender.com/api/health)
- **GitHub Repository**: [https://github.com/Rohitdusane07/ChronoGate-Time_Based_Access_Window_System](https://github.com/Rohitdusane07/ChronoGate-Time_Based_Access_Window_System)
- **Local Frontend (React + Vite)**: `http://127.0.0.1:5173/` (or `http://localhost:5173/`)
- **Local Backend API (Express)**: `http://localhost:5000/`

### Production Deployment (Render + Vercel)
- **Backend (Render)**: Root Directory `backend`, Build `npm install`, Start `npm start`, Environment Variables `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://chronogate-zeta.vercel.app`, `NODE_ENV=production`.
- **Frontend (Vercel)**: Root Directory `project` (uses `project/vercel.json` for SPA routing), Build `npm run build`, Output `dist`, Environment Variable `VITE_API_URL=https://chronogate-time-based-access-window.onrender.com`.

---

## Author

Developed by **[@ Rohit Vijay Dusane](https://www.linkedin.com/in/rohitdusane07/)**

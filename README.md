Step 0 — Initialize Git on main
powershell
cd D:\Downloads\ChronoGate
git init -b main
git add .gitignore README.md
git commit -m "chore: add root gitignore and project README"
Branch 1 — feature/backend-core-models

(Express server, MongoDB connection, middleware, Mongoose schemas)

powershell
git checkout -b feature/backend-core-models
git add backend/package.json backend/package-lock.json backend/.env.example backend/.gitignore backend/src/server.js backend/src/app.js backend/src/config backend/src/models backend/src/middleware backend/src/utils
git commit -m "feat: add express server, middleware, and mongoose models"
git checkout main
git merge --no-ff feature/backend-core-models
Branch 2 — feature/auth-rbac

(JWT cookie auth, bcrypt hashing, Admin/User login, registration, route guards)

powershell
git checkout -b feature/auth-rbac
git add backend/src/controllers/authController.js backend/src/controllers/userController.js backend/src/routes/authRoutes.js backend/src/routes/userRoutes.js project/package.json project/package-lock.json project/index.html project/src/main.jsx project/src/App.jsx project/src/api/client.js project/src/context/AuthContext.jsx project/src/context/ToastContext.jsx project/src/routes/guards.jsx project/src/pages/auth
git commit -m "feat: implement JWT auth, bcrypt, RBAC, and auth pages"
git checkout main
git merge --no-ff feature/auth-rbac
Branch 3 — feature/access-window-engine

(Server-time window validation, instant revocation, live countdown, protected resources)

powershell
git checkout -b feature/access-window-engine
git add backend/src/services/accessService.js backend/src/controllers/accessController.js backend/src/controllers/resourceController.js backend/src/routes/accessRoutes.js backend/src/routes/resourceRoutes.js project/src/hooks/useNow.js project/src/utils/helpers.js project/src/components/modals project/src/components/dashboard project/src/pages/user/MyAccess.jsx project/src/pages/admin/AccessWindows.jsx
git commit -m "feat: implement time-window engine, instant revocation, and protected resources"
git checkout main
git merge --no-ff feature/access-window-engine
Branch 4 — feature/realtime-audit-dashboards

(SSE real-time updates, User & Admin dashboards, logs, history, notifications)

powershell
git checkout -b feature/realtime-audit-dashboards
git add backend/src/services/auditService.js backend/src/services/realtimeService.js backend/src/controllers/dashboardController.js backend/src/controllers/logController.js backend/src/controllers/historyController.js backend/src/controllers/notificationController.js backend/src/routes/dashboardRoutes.js backend/src/routes/logRoutes.js backend/src/routes/historyRoutes.js backend/src/routes/notificationRoutes.js backend/src/routes/eventRoutes.js project/src/context/AppDataContext.jsx project/src/components/charts project/src/components/common/ConfirmDialog.jsx project/src/components/common/EmptyState.jsx project/src/components/common/Pagination.jsx project/src/components/common/StatCard.jsx project/src/components/common/StatusBadge.jsx project/src/components/common/Modal.jsx project/src/pages/admin/AdminDashboard.jsx project/src/pages/admin/UserManagement.jsx project/src/pages/admin/AccessLogs.jsx project/src/pages/user/UserDashboard.jsx project/src/pages/user/AccessHistory.jsx project/src/pages/user/Notifications.jsx project/src/pages/user/Settings.jsx
git commit -m "feat: add SSE real-time sync, dashboards, audit logs, and history"
git checkout main
git merge --no-ff feature/realtime-audit-dashboards
Branch 5 — feature/cybersecurity-ui-theme

(Midnight-blue #020617 dark theme, light theme, shield visual, 4-sided border animation, LinkedIn footer)

powershell
git checkout -b feature/cybersecurity-ui-theme
git add project/public/chronogate.svg project/src/context/ThemeContext.jsx project/src/utils/storage.js project/src/styles project/src/components/auth/CyberShieldVisual.jsx project/src/components/common/Logo.jsx project/src/components/common/DeveloperFooter.jsx project/src/components/layout
git commit -m "style: add midnight-blue cybersecurity theme, border animations, and footer"
git checkout main
git merge --no-ff feature/cybersecurity-ui-theme
Branch 6 — chore/vscode-dev-setup

(VS Code launch tasks, Vite API proxy, frontend .gitignore, default admin initializer)

powershell
git checkout -b chore/vscode-dev-setup
git add .vscode/tasks.json project/.gitignore project/vite.config.js backend/src/seed
git commit -m "chore: add vscode tasks, vite proxy, and admin seed setup"
git checkout main
git merge --no-ff chore/vscode-dev-setup
Step 7 — Connect GitHub & Push All Branches

Replace <your-username> with your GitHub username:

powershell
git remote add origin https://github.com/<your-username>/ChronoGate.git
git push -u origin --all
Quick Safety Check Before Pushing

Run this to confirm backend/.env and node_modules/ are not staged:

powershell
git status
git branch -a






JWT_SECRET field):
  
powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"






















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
git clone https://github.com/<your-username>/ChronoGate.git
cd ChronoGate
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

## Live Frontend and Backend Links

- **Local Frontend (React + Vite)**: `http://127.0.0.1:5173/` (or `http://localhost:5173/`)
- **Local Backend API (Express)**: `http://localhost:5000/`
- **Backend Health Check**: `http://localhost:5000/api/health`

*(If deployed to hosting platforms such as Vercel/Netlify for the frontend and Render/Railway for the backend, replace the URLs above with your live deployment links and update `CLIENT_URL` in `backend/.env` and `VITE_API_URL` in `project/`.)*

---

## Author

Developed by **[@ Rohit Vijay Dusane](https://www.linkedin.com/in/rohitdusane07/)**

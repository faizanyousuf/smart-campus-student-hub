# Smart Campus Student Hub

A full-stack campus portal for notices, complaints, lost & found, and role-aware dashboards.

- GitHub repo: `https://github.com/faizanyousuf/smart-campus-student-hub.git`

## Stack

| Layer | Technology |
|---|---|
| Backend | Java 17, Spring Boot 3.3.5, Maven |
| Database | MySQL 8, schema managed by `schema.sql` (`ddl-auto: none`) |
| Security | Spring Security + stateless JWT (BCrypt passwords) |
| Frontend | React 18, Vite 5, Axios, React Router v6 |
| Tests | JUnit 5 + Mockito (`spring-boot-starter-test`) |

## Modules

- **Auth** — register, login, `/auth/me` session restore, logout
- **Notices** — public reading; staff/admin create, edit, pin, unpin, delete (author taken from the signed-in user)
- **Complaints** — students submit and view their own; staff/admin assign and change status
- **Lost & Found** — report items, claim **FOUND** items only, approve/reject claims, item status updates. Submitting a claim moves the item to `MATCHED`; staff approval moves it to `CLAIMED`; rejecting the last pending claim returns it to `OPEN`.
- **Dashboard** — role-aware summary counts

## Repository layout

```text
smart-campus/
├── DEPLOY_ORACLE.md           # one-VM deployment guide
├── docker-compose.yml         # MySQL + API + Caddy/React on one host
├── .env.example               # server secrets template (copy to .env)
├── deploy/oracle/init-db.sh   # loads schema.sql on first DB boot
├── backend/smart-campus-api/
│   ├── Dockerfile
│   └── src/main/
│       ├── java/com/smartcampus/hub/
│       │   ├── config/        # Admin bootstrap (env-driven)
│       │   ├── controller/    # REST controllers
│       │   ├── dto/           # Request/response records
│       │   ├── entity/        # JPA entities
│       │   ├── exception/     # Global API error handling
│       │   ├── repository/    # Spring Data repositories
│       │   ├── security/      # JWT filter, service, config
│       │   └── service/       # Business logic
│       └── resources/
│           ├── application.yml
│           └── db/schema.sql
└── frontend/
    ├── Dockerfile             # Node build -> Caddy static server
    ├── Caddyfile              # HTTPS + SPA fallback + /api proxy
    └── src/
        ├── api/               # Axios helper with JWT interceptor
        ├── components/        # Layout, ProtectedRoute, UI primitives
        ├── context/           # AuthContext
        └── pages/             # auth, dashboard, notices, complaints, lostfound, admin
```

## Local setup

### 1. Database

Create the database and application user in MySQL, then load:

```text
backend/smart-campus-api/src/main/resources/db/schema.sql
```

The committed schema is the source of truth. Hibernate uses:

```yaml
spring.jpa.hibernate.ddl-auto: none
```

### 2. Local configuration

Create the ignored file:

```text
backend/smart-campus-api/src/main/resources/application-local.yml
```

It must contain the real datasource password and the JWT secret:

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/smart_campus_hub
    username: smartcampus
    password: YOUR_DB_PASSWORD

app:
  jwt:
    secret: YOUR_LONG_RANDOM_SECRET
    expiration-ms: 86400000
```

Generate a secret with:

```bash
openssl rand -base64 48
```

Never commit this file.

### 3. Backend

```bash
cd backend/smart-campus-api
mvn clean compile
mvn test
mvn spring-boot:run
```

The API starts on `http://localhost:8080`. Health check: `GET /api/health`.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 5. First admin (real deployments)

There is no demo/seed data. Create the first admin by setting these environment variables once (or insert an ADMIN user directly in the DB):

```bash
APP_BOOTSTRAP_ADMIN_EMAIL=admin@yourcampus.edu
APP_BOOTSTRAP_ADMIN_PASSWORD='a-strong-password'
APP_BOOTSTRAP_ADMIN_FULL_NAME='Campus Admin'
```

The bootstrap runs on startup and only creates the admin if that email does not already exist. Remove the password env var after the first successful start.

## Main API endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/login` | public |
| POST | `/api/auth/register` | public |
| GET | `/api/auth/me` | authenticated |
| GET | `/api/health` | public |
| GET/POST/PUT/PATCH/DELETE | `/api/notices/**` | reads public, writes staff/admin |
| GET/POST | `/api/complaints` | authenticated |
| PATCH | `/api/complaints/{id}/assign` | staff/admin |
| PATCH | `/api/complaints/{id}/status` | staff/admin |
| GET/POST | `/api/lost-items` | authenticated |
| GET | `/api/lost-items/type/{LOST\|FOUND}` | authenticated |
| POST | `/api/lost-items/{id}/claims` | authenticated |
| GET | `/api/claims` | authenticated |
| PATCH | `/api/claims/{id}/decision` | staff/admin |
| GET | `/api/dashboard` | authenticated |

## Real deployment (recommended: one Oracle Always Free VM)

This project is a static React SPA + a stateful Spring Boot API + MySQL. Instead of three providers, everything runs on **one free server**:

| Piece | Runs as |
|---|---|
| Frontend | Built React files served by **Caddy** (free automatic HTTPS, SPA fallback) |
| Backend | Spring Boot container from `backend/smart-campus-api/Dockerfile` |
| Database | MySQL 8 container; `schema.sql` loads automatically on first boot |

Full click-by-click instructions: **[DEPLOY_ORACLE.md](DEPLOY_ORACLE.md)**. Short version:

1. Create an Oracle Cloud Always Free **Ampere A1** VM (2 OCPU / 12 GB), Ubuntu 24.04 ARM.
2. Open ports **80** and **443**; point a free domain (e.g. DuckDNS) at the public IP.
3. Install Docker + Compose, clone the repo, copy `.env.example` to `.env`, fill in the secrets.
4. `docker compose up -d --build` — Caddy serves the app at `https://<your-domain>` and proxies `/api` to the backend.
5. Sign in with the bootstrap admin, then remove `APP_BOOTSTRAP_ADMIN_PASSWORD` from `.env`.

> **Why not Aiven/PlanetScale?** Both retired their free MySQL plans. Oracle Always Free is genuinely free forever and keeps all three pieces on one box.
>
> **Alternatives:** Railway can host MySQL + backend + frontend in one project on its $0 plan (with a $5/month usage cap and sleeping services); Vercel (frontend) + Render (backend) also works. Vercel serverless is not a good fit for a long-running Spring Boot/JPA app.

### Production checklist

- `APP_JWT_SECRET` is a long random value (app refuses to start without it).
- `APP_CORS_ALLOWED_ORIGIN_PATTERNS` is locked to the real domain (not `*`).
- Secrets live only in `.env` on the server (git-ignored) or in platform secret managers.
- HTTPS is provided by Caddy (or the platform) — no plain HTTP in production.
- No demo/seed data; first admin created via bootstrap env vars, then removed.

## Verification commands

```bash
# Backend tests
cd backend/smart-campus-api
mvn test

# Frontend production build
cd ../../frontend
npm run build

# Git safety
cd ..
git status --short
git log --oneline -5
git ls-files | grep -E '(application-local|\.env$|node_modules|target/)' || echo "No secrets or build output tracked"
```

## Troubleshooting

Expired tokens are renewed **before** a request is sent, so a normal expiry never produces a visible `401`. If you still see `Your session has expired`:

1. Click **Sign out**, then sign in again. This rewrites the renewal credentials.
2. Hard-refresh (`Ctrl+Shift+R`) so the old JS bundle is discarded.
3. Restart the frontend with a clean Vite cache if the problem predates the latest build:

```bash
cd frontend
npm run dev -- --force
```

Only as a last resort, clear browser storage and sign in once more:

```js
// Browser console on http://localhost:5173
localStorage.clear();
sessionStorage.clear();
location.href = '/login';
```

Use `http://localhost:5173` and make sure only one backend is listening on port `8080`.

## Safety

The frontend keeps the signed-in credentials in browser storage (`sessionStorage` with a `localStorage` fallback) and renews an expired JWT proactively, with a `401` retry as a fallback. These values are never logged or committed. Signing out clears both stores.

`.gitignore` blocks:

- `.env`, `.env.*` except `.env.example`
- `application-local.yml` / `.properties`
- `node_modules/`, `target/`, `dist/`
- local database and log files

Only source code, committed SQL, lockfiles, and documentation are tracked.

## Roadmap — complete

1. Folder + GitHub repo + first commit
2. Project folder structure
3. MySQL setup and tables
4. Spring Boot basics
5. JPA entities
6. Repositories and seed data
7. DTOs, services, controllers
8. Spring Security + JWT
9. React setup + API helper
10. Login/Register + session restore
11. Notices module
12. Complaints module
13. Lost & Found + claims
14. Role dashboards
15. React Router + protected routes
16. Backend unit tests
17. Docs, cleanup and final verification

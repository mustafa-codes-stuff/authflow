# AuthFlow

AuthFlow is a scalable, full-stack authentication system designed as a technical portfolio demonstration. It showcases industry standard practices for user authentication, multi-factor authentication (MFA), session management, rate limiting, and an innovative AI-powered log analysis feature.

## Screenshots

<div align="center">
  <img src="./assets/login_page_mockup.png" alt="Login Page Mockup" width="800" />
  <p><i>Modern, dark-themed Login Page</i></p>

  <br />

  <img src="./assets/dashboard_page_mockup.png" alt="Dashboard Page Mockup" width="800" />
  <p><i>Admin Dashboard with real-time auth logs and metrics</i></p>

  <br />

  <img src="./assets/ai_analysis_mockup.png" alt="AI Log Analysis Mockup" width="800" />
  <p><i>AI-powered Log Analysis feature using Anthropic's Claude API</i></p>
</div>

## Features

- **User Registration & Login:** Secure password hashing using `bcryptjs`.
- **Multi-Factor Authentication (MFA):** Optional Two-Factor Authentication via OTP.
- **Session Management:** Secure token-based sessions utilizing PostgreSQL for persistence and Redis for fast validation and invalidation. JWTs are used for stateless client-side verification.
- **Rate Limiting:** Protects the login endpoints against brute-force attacks by limiting failed attempts per IP address using Redis.
- **Auditing & Logging:** Comprehensive tracking of all authentication events (`LOGIN_ATTEMPT`, `MFA_VERIFY`, `LOGOUT`), including status, IP addresses, and user-agent metadata.
- **AI Log Analysis:** Integrates the Anthropic Claude API to analyze authentication logs, intelligently identifying root causes of failures and providing actionable security fixes.
- **Modern UI:** Built with Next.js (App Router), Tailwind CSS, and Lucide icons featuring a clean, responsive, dark-themed minimal design.

## Architecture & Tech Stack

### Frontend (`/client`)
- **Framework:** Next.js 14+ (React 18)
- **Styling:** Tailwind CSS (Dark theme)
- **State Management:** Custom React Hooks (`useAuth`)
- **API Communication:** Native `fetch` with an `apiFetch` wrapper that automatically intercepts and attaches the `Authorization` Bearer token.

### Backend (`/server`)
- **Framework:** Node.js with Express.js
- **Database:** PostgreSQL (via `pg` pool) for persistent storage of users, sessions, MFA codes, and logs.
- **Caching & Rate Limiting:** Redis (via `ioredis`) for session validation, invalidation, and rate limiting login attempts.
- **Authentication:** `jsonwebtoken` (JWT) and `bcryptjs`.
- **AI Integration:** Anthropic API (`claude-sonnet-4-20250514` / `claude-3-5-sonnet-20241022`) via native `fetch`.

## Folder Structure

\`\`\`text
authflow/
├── client/                 # Next.js Frontend
│   ├── app/                # App Router pages (login, register, dashboard, etc.)
│   ├── components/         # Reusable UI components (Button, Card, Input, Table)
│   ├── hooks/              # Custom hooks (useAuth)
│   ├── services/           # Frontend API service
│   └── ...                 # Next.js configuration files
├── server/                 # Express Backend
│   ├── src/
│   │   ├── config/         # DB and Redis configuration
│   │   ├── controllers/    # Route controllers
│   │   ├── db/             # schema.sql and seed.js
│   │   ├── middleware/     # Auth and Error handling middleware
│   │   ├── routes/         # API routing
│   │   ├── services/       # Core business logic (Auth, MFA, Sessions, AI, Logs)
│   │   └── app.js          # Express application entry point
│   └── package.json
├── .env                    # Shared environment variables
├── README.md               # Project documentation
└── DEPLOYMENT.md           # Instructions for local execution and server deployment
\`\`\`

## Quick Start & Deployment

For detailed instructions on how to set up the database, run the application locally, or deploy it to a production server, please refer to the [DEPLOYMENT.md](./DEPLOYMENT.md) file.

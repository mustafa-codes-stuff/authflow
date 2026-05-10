# AuthFlow: Complete System Workflow & Architecture Guide

This guide is designed for developers, interviewers, and system architects to understand the internal workings of the AuthFlow project. It details the technical decisions, the flow of data, and how the various components interact to create a secure, scalable authentication system.

---

## 1. Introduction & Purpose

AuthFlow is a full-stack web application designed to demonstrate industry best practices in user authentication and system security. It goes beyond a simple email/password login by implementing:
- **Multi-Factor Authentication (MFA)** to prevent unauthorized access even if credentials are compromised.
- **Robust Session Management** using a hybrid approach of JWTs, Redis, and PostgreSQL.
- **Brute-force Protection** via IP-based rate limiting.
- **Intelligent Log Auditing** using an integration with Anthropic's Claude AI to automatically analyze authentication failures.

---

## 2. Architecture Overview

The system follows a classic decoupled client-server architecture:

*   **Client (Frontend)**: A Next.js application responsible for rendering the UI, managing client-side routing, and securely storing the session tokens in memory/localStorage.
*   **Server (Backend)**: An Express.js application acting as a REST API. It handles all business logic, cryptography, session validation, and database interactions.
*   **Persistent Storage**: PostgreSQL is the single source of truth for user profiles, session audit logs, and authentication events.
*   **In-Memory Cache**: Redis acts as a high-speed cache for rate-limiting counters and active session validation.

---

## 3. Technology Stack & Rationale

| Technology | Role | Rationale for Selection |
| :--- | :--- | :--- |
| **Next.js (App Router)** | Frontend Framework | Provides out-of-the-box performance optimizations, an intuitive file-based routing system, and easy integration with TailwindCSS. The `use client` directive allows for interactive components where needed. |
| **Node.js + Express** | Backend API | Lightweight, unopinionated, and boasts a massive ecosystem. It is ideal for building quick REST APIs and writing custom middleware. |
| **PostgreSQL** | Primary Database | Chosen for its ACID compliance and relational integrity. Authentication requires strict data consistency (e.g., ensuring emails are unique). |
| **Redis** | Caching & Rate Limiting | Provides extremely fast, atomic, in-memory operations. Checking a JWT against a PostgreSQL database on *every single request* is a major performance bottleneck; Redis solves this. |
| **JSON Web Tokens (JWT)** | Session Token Format | Allows the server to issue a signed token that the client can safely store and send with requests. The server can cryptographically verify it without needing to look up the user profile every time. |
| **bcryptjs** | Password Hashing | The industry standard for hashing passwords. It uses an adaptive work factor (salt rounds) to deliberately slow down the hashing process, defending against brute-force and rainbow table attacks. |

---

## 4. Core System Workflows

### 4.1 Registration Flow
1. **Client**: Submits `email` and `plainTextPassword` to `/auth/register`.
2. **Server (`authController.js`)**: Validates the presence of inputs.
3. **Server (`authService.js`)**: Uses `bcrypt` to generate a random salt and hash the password.
4. **Database**: Attempts to insert the record into the `users` table. If the email already exists, Postgres throws a unique constraint error (code `23505`), which the server catches and returns as a 409 Conflict.
5. **Response**: Returns the newly created user object (excluding the hash).

### 4.2 Login & MFA Flow
1. **Client**: Submits credentials to `/auth/login`.
2. **Rate Limiting**: The server checks Redis. If the IP address has attempted > 5 logins in the last minute, the request is rejected immediately (HTTP 429).
3. **Validation**: The server fetches the user by email from Postgres and uses `bcrypt.compare()` against the stored hash.
4. **MFA Fork**:
   - **MFA Disabled**: The server immediately generates a session (JWT) and returns it.
   - **MFA Enabled**: The server generates a 6-digit OTP, stores it in Postgres (`mfa_codes`) with a 5-minute expiration, and returns `requiresMfa: true` alongside the `userId`. *No JWT is issued yet.*
5. **MFA Verification (If applicable)**:
   - Client redirects the user to the MFA screen and submits the `code` and `userId` to `/auth/mfa/verify`.
   - The server verifies the code is correct, not expired, and not already used (to prevent replay attacks).
   - Upon success, the final session (JWT) is generated.

### 4.3 Hybrid Session Management Flow
This project implements a highly secure session architecture:
1. **Creation**: When a user successfully authenticates, `sessionService.js` creates a signed JWT containing the `userId`.
2. **Persistence**: The session metadata (device, IP, expiration) is written to Postgres for long-term auditing.
3. **Caching**: The session is written to Redis (`SET session:{userId}:{token}`).
4. **Validation (Middleware)**: On protected routes, `authMiddleware.js` first validates the JWT cryptographically. Then, it checks Redis. If the key exists in Redis, the request is allowed.
5. **Invalidation (Logout)**: The token is deleted from Redis instantly. Because the middleware checks Redis, the JWT is immediately rendered useless, solving the common "cannot revoke JWTs" problem.

### 4.4 AI Log Analysis Flow
1. **Logging**: Every auth event (success, failure, logout) is recorded in the `auth_logs` Postgres table.
2. **Client Request**: The admin copies a JSON array of logs from the dashboard and submits it to the `/ai/explain` endpoint.
3. **AI Service**: `aiService.js` constructs a strict System Prompt instructing the LLM to output *only* JSON.
4. **Claude API**: The logs are sent to the Anthropic API (Claude 3.5 Sonnet) for analysis.
5. **Parsing**: The backend parses the LLM's text output into a JSON object (`{ rootCause, explanation, suggestedFix }`) and returns it to the client for rendering.

---

## 5. Codebase Navigation Guide

When reviewing or extending the codebase, refer to these key directories:

### Frontend (`/client`)
- **`app/`**: Next.js App Router pages. Look at `login/page.jsx` and `dashboard/page.jsx` for the main UI flows.
- **`hooks/useAuth.js`**: The central brain of the frontend. It manages the token in `localStorage`, handles redirects for unauthenticated users, and manages the global user state.
- **`services/api.js`**: The `apiFetch` wrapper. All API calls route through here so the JWT Authorization header can be attached automatically.

### Backend (`/server/src`)
- **`controllers/authController.js`**: The entry point for HTTP requests. Contains the rate limiting and routing logic for login/registration.
- **`services/`**: The core business logic.
  - `auth/authService.js`: Password hashing and basic DB lookups.
  - `sessions/sessionService.js`: The complex JWT + Redis + Postgres hybrid session logic.
  - `mfa/mfaService.js`: OTP generation and validation.
- **`middleware/authMiddleware.js`**: The gatekeeper for protected routes. Enforces the dual-layer JWT + Redis validation.

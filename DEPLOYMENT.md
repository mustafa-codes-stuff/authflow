# Deployment Guide

This document provides instructions for setting up the AuthFlow application locally for development, and guidelines for deploying it to a production server environment.

---

## 1. Local Development Setup

To run AuthFlow on your local machine, ensure you have the following prerequisites installed:
- Node.js (v18 or higher recommended)
- PostgreSQL (running on default port 5432)
- Redis (running on default port 6379)
- An Anthropic API Key for the AI Analysis feature

### Step 1: Environment Variables

At the root of the `authflow` directory, there is a `.env` file. Open it and update the `ANTHROPIC_API_KEY` (and database credentials if your local PostgreSQL setup uses a different username/password than default):

\`\`\`env
PORT=4000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_NAME=authflow
REDIS_URL=redis://localhost:6379
JWT_SECRET=your_super_secret_jwt_string
ANTHROPIC_API_KEY=sk-ant-your-real-key-here
NEXT_PUBLIC_API_URL=http://localhost:4000
\`\`\`

### Step 2: PostgreSQL Database Creation

Create the `authflow` database in PostgreSQL:
\`\`\`bash
psql -U postgres -c "CREATE DATABASE authflow;"
\`\`\`

### Step 3: Install Dependencies & Seed Data

Open two terminal windows/tabs, one for the backend and one for the frontend.

**Backend (`/server`):**
\`\`\`bash
cd authflow/server
npm install
# This command runs schema.sql and populates mock users/logs
npm run seed
\`\`\`

**Frontend (`/client`):**
\`\`\`bash
cd authflow/client
npm install
\`\`\`

### Step 4: Run the Application

**Start the Backend:**
\`\`\`bash
cd authflow/server
npm run dev
# Server listening on port 4000
\`\`\`

**Start the Frontend:**
\`\`\`bash
cd authflow/client
npm run dev
# Next.js listening on port 3000
\`\`\`

Navigate to `http://localhost:3000` in your browser. You can log in using the seeded test accounts:
- **Alice** (No MFA): `alice@demo.com` / `demo1234`
- **Bob** (MFA Enabled): `bob@demo.com` / `demo1234` (Check the backend console output for the 6-digit OTP).

---

## 2. Production Server Deployment

When deploying to a remote server (e.g., AWS EC2, DigitalOcean Droplet, or Heroku/Vercel combination), you will need to separate the frontend and backend deployments, or serve them from the same reverse proxy (like Nginx).

### Prerequisites
- A Linux server (Ubuntu 22.04 recommended)
- Node.js & npm installed
- PM2 installed globally (`npm install -g pm2`) for process management
- PostgreSQL database (managed service like AWS RDS, or installed on the server)
- Redis instance (managed service like Elasticache, or installed on the server)
- Nginx installed for reverse proxying

### Backend Deployment (Express)

1. Clone your repository onto the server.
2. Navigate to the `server` directory and run `npm install`.
3. Create a production `.env` file in the root directory with production database/redis URIs and a strong randomly generated `JWT_SECRET`.
4. Run database migrations/seeds if this is the first deployment: `npm run seed`.
5. Start the backend with PM2:
   \`\`\`bash
   pm2 start src/app.js --name "authflow-api"
   pm2 save
   pm2 startup
   \`\`\`

### Frontend Deployment (Next.js)

1. Navigate to the `client` directory on the server.
2. Ensure the `.env` (or `.env.local`) file contains the correct production URL for your backend API:
   \`\`\`env
   NEXT_PUBLIC_API_URL=https://api.yourdomain.com
   \`\`\`
3. Install dependencies: `npm install`
4. Build the production Next.js bundle: `npm run build`
5. Start the frontend with PM2:
   \`\`\`bash
   pm2 start npm --name "authflow-client" -- start
   pm2 save
   \`\`\`

*(Alternatively, you can easily deploy the `/client` folder to Vercel or Netlify simply by connecting your GitHub repository).*

### Nginx Configuration

Configure Nginx to route traffic to the PM2 processes.

Create a file at `/etc/nginx/sites-available/authflow`:

\`\`\`nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend (Next.js running on port 3000)
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API (Express running on port 4000)
    location /api/ {
        # Rewrite to remove /api before hitting Express if needed, 
        # or update Express routes to include /api prefix.
        proxy_pass http://localhost:4000/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        
        # Pass real IP for rate limiting
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
\`\`\`

Enable the site and restart Nginx:
\`\`\`bash
sudo ln -s /etc/nginx/sites-available/authflow /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
\`\`\`

Finally, secure your domain with Let's Encrypt / Certbot to enable HTTPS!

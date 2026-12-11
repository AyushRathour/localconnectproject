# LocalConnect — Local Services Marketplace

**Tagline:** Find Trusted Local Services Near You.

LocalConnect is a full-stack local services marketplace connecting customers with local electricians, plumbers, carpenters, home cleaners, AC technicians, painters, appliance repair specialists, and tutors.

## Key Features

- **Public Marketplace**: Landing page with search, popular categories, featured professionals, live multi-filter Services Directory, detailed Provider Profiles, About Us, and Contact Support.
- **Authentication & RBAC**: JWT authentication, `bcryptjs` password hashing, `HttpOnly; Secure; SameSite=None; Partitioned` session cookies + in-memory `Authorization: Bearer` tokens, and strict server-side Role-Based Access Control (`customer`, `provider`, `admin`).
- **Customer Dashboard**: Overview metrics, booking history & live status tracking, cancellation of eligible bookings, saved providers, completed-booking review submission, profile & photo updates, and password settings.
- **Service Provider Dashboard**: Profile & portfolio management, custom service pricing menu, incoming booking request approvals, job status progression (`pending` → `accepted` → `in_progress` → `completed`), working hours & service areas, and private verification document submission.
- **Admin Dashboard**: Live database metrics, customer and provider account moderation (suspend/activate), manual provider verification review with authenticated private document viewer, service category CRUD, platform-wide booking ledger, review moderation, and support inbox.
- **Honest Verification & Reviews**: The Verified badge is granted strictly upon administrator approval. Customer reviews are stored in the database and can only be submitted after completed bookings.

## Technology Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, React Hook Form, React Hot Toast, Lucide React
- **Backend**: Node.js, Express.js, Helmet, CORS, Express Rate Limit, Multer, Cookie Parser, JWT, bcryptjs
- **Database**: MongoDB + Mongoose schemas (with automatic local persistent JSON store fallback when `MONGO_URI` is not set)

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your values:
   - `MONGO_URI`: Your MongoDB connection string (optional in local preview; falls back to `backend/data/localconnect.db.json`).
   - `JWT_SECRET`: Strong 32+ character secret for signing JWT tokens.
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD`: Optional credentials to automatically seed the administrator account on startup. If omitted, use the one-time **First-Run Admin Setup** form on `/login` (locks permanently after the first admin is created).

3. **Run development server**
   ```bash
   npm run dev
   ```
   The full-stack Express API and React frontend run together on `http://localhost:3000`.

4. **Optional CLI Seed**
   ```bash
   npm run seed
   ```

5. **Production Build**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## API Documentation

See [`documentation/API.md`](documentation/API.md) for the complete REST API specification.

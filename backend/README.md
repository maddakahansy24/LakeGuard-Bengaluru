# LakeGuard Bengaluru — Backend API

REST API backend for **LakeGuard Bengaluru**, a Smart Lake Pollution Reporting and Monitoring Platform built with Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcryptjs, and Multer (ES Modules).

## Folder Structure

```text
backend/
  config/
    db.js                   # MongoDB Atlas connection with DNS SRV fallback
    storage.js              # Configurable image storage settings
  controllers/
    authController.js       # Citizen registration, login, current user profile
    complaintController.js  # Complaint creation, listing, detail, status, assignment
    adminController.js      # Dashboard stats, user management, role updates
  middleware/
    authMiddleware.js       # JWT Bearer token verification
    roleMiddleware.js       # Role-based access control (citizen, official, admin)
    uploadMiddleware.js     # Multer image validation (JPEG/PNG/WebP, max 5 MB)
    errorMiddleware.js      # 404 and centralized error handling
  models/
    User.js                 # User schema with bcryptjs hashing and hidden password
    Complaint.js            # Complaint schema with Bengaluru lake categories & statuses
  routes/
    authRoutes.js           # /api/auth/*
    complaintRoutes.js      # /api/complaints/*
    adminRoutes.js          # /api/admin/*
  utils/
    apiResponse.js          # Standardized { success, message, data } responses
    generateToken.js        # JWT token generator
    validators.js           # ObjectId, URL, and regex validation helpers
    seedAccounts.js         # Controlled CLI utility to create official/admin accounts
  tests/
    api.test.js             # Automated Node.js integration tests against MongoDB Atlas
  uploads/                  # Local uploaded images (when STORAGE_PROVIDER=local)
  server.js                 # Express app entrypoint
  package.json
  .env.example
```

## Prerequisites

- Node.js v18+ (tested on Node.js v26.1.0)
- A MongoDB Atlas cluster

## MongoDB Atlas Configuration

1. Create a free M0 cluster in [MongoDB Atlas](https://cloud.mongodb.com).
2. Under **Security -> Database Access**, create a database user with Read/Write permissions.
3. Under **Security -> Network Access**, add your current IP address (or `0.0.0.0/0` for temporary development access on dynamic networks).
4. Under **Database -> Connect -> Drivers**, copy your `mongodb+srv://...` connection string.
5. Include the database name `lakeguard_bengaluru` in the path (e.g. `mongodb+srv://<username>:<password>@<cluster-url>/lakeguard_bengaluru?retryWrites=true&w=majority`).
   - Note: If the URI ends with `/` without a database name, `config/db.js` automatically defaults to `lakeguard_bengaluru`.
   - Note: `config/db.js` also includes an automatic DNS fallback (`8.8.8.8`, `1.1.1.1`) for Windows environments where Node's `c-ares` resolver encounters `querySrv ECONNREFUSED`.

## Local Setup

1. Navigate to the backend folder and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
3. Fill in `MONGO_URI`, a strong random `JWT_SECRET`, and `CLIENT_URL` (e.g. `http://localhost:5173`).
4. Start the server:
   - Development (auto-reloads on file changes):
     ```bash
     npm run dev
     ```
   - Production:
     ```bash
     npm start
     ```
5. Verify health endpoint:
   `GET http://localhost:5000/api/health`

## Creating Official and Admin Accounts

Public registration (`POST /api/auth/register`) creates **citizen** accounts only. To provision `official` or `admin` accounts securely:

```bash
node utils/seedAccounts.js --role=admin --name="System Admin" --email="admin@lakeguard.local" --password="YourStrongPassword"
node utils/seedAccounts.js --role=official --name="Lake Officer" --email="official@lakeguard.local" --password="YourStrongPassword"
```

## Running Automated Tests

Ensure `backend/.env` is configured and your IP is whitelisted in MongoDB Atlas, then run:

```bash
npm test
```

## API Documentation

Full endpoint specifications, request/response schemas, role permissions, and React + Axios examples are documented in [../documentation/api-documentation.md](../documentation/api-documentation.md).

# LakeGuard Bengaluru — Backend API Documentation

Base URL (Local Development): `http://localhost:5000`

All responses follow a consistent JSON envelope:

- **Success**:
  ```json
  {
    "success": true,
    "message": "Descriptive success message",
    "data": {}
  }
  ```
- **Error**:
  ```json
  {
    "success": false,
    "message": "Descriptive error message"
  }
  ```

---

## 0. Quick Endpoint Summary (All 13 Endpoints)

| # | Method & Path | Auth | Allowed Roles | Purpose |
| :- | :--- | :--- | :--- | :--- |
| 1 | `GET /api/health` | Public | Any | API & MongoDB health check |
| 2 | `POST /api/auth/register` | Public | Any (creates `citizen` only) | Register citizen account |
| 3 | `POST /api/auth/login` | Public | Any | Login & receive JWT |
| 4 | `GET /api/auth/me` | JWT | `citizen`, `official`, `admin` | Get logged-in user profile |
| 5 | `POST /api/complaints` | JWT | `citizen`, `official`, `admin` | Submit complaint (+ optional photo) |
| 6 | `GET /api/complaints/my` | JWT | `citizen`, `official`, `admin` | List logged-in user's complaints |
| 7 | `GET /api/complaints` | JWT | `official`, `admin` | List/filter complaints |
| 8 | `GET /api/complaints/:id` | JWT | `citizen` (owner), `official`, `admin` | Get single complaint details |
| 9 | `PATCH /api/complaints/:id/status` | JWT | `official`, `admin` | Update status & add remarks |
| 10 | `PATCH /api/complaints/:id/assign` | JWT | `admin` | Assign complaint to an official |
| 11 | `GET /api/admin/stats` | JWT | `admin` | Dashboard summary statistics |
| 12 | `GET /api/admin/users` | JWT | `admin` | List/search users (no passwords) |
| 13 | `PATCH /api/admin/users/:id/role` | JWT | `admin` | Update user role |

---

## 1. Constants & Enums

### User Roles (`role`)
- `citizen` (default for public registration)
- `official`
- `admin`

> **Security Note:** Public registration (`POST /api/auth/register`) always creates `citizen` accounts and ignores any client-supplied `role`. `official` and `admin` accounts must be created via `backend/utils/seedAccounts.js` or promoted by an existing `admin` via `PATCH /api/admin/users/:id/role`.

### Complaint Categories (`category`)
- `Plastic and solid waste`
- `Sewage discharge`
- `Water contamination`
- `Dead fish or aquatic life`
- `Illegal dumping`
- `Other environmental concerns`

### Complaint Statuses (`status`)
- `Pending` (default on creation)
- `In Progress`
- `Resolved`

---

## 2. Authentication Header

Protected endpoints require a JWT Bearer token in the `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

Common authentication/authorization error responses:
- `401 Unauthorized` — Missing, malformed, invalid, or expired token.
- `403 Forbidden` — Valid token, but the authenticated user's role does not permit the action.

---

## 3. Health Check Endpoint

### `GET /api/health`
- **Auth:** Public
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "LakeGuard Bengaluru API is healthy",
    "data": {
      "status": "ok",
      "database": "connected",
      "environment": "development",
      "uptimeSeconds": 12,
      "timestamp": "2026-12-09T08:50:00.000Z"
    }
  }
  ```

---

## 4. Authentication Endpoints (`/api/auth`)

### `POST /api/auth/register`
Register a new **citizen** account.

- **Auth:** Public
- **Request Body (`application/json`):**
  ```json
  {
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "password": "Password123"
  }
  ```
- **Validation Rules:**
  - `name`: required, min `2` characters, max `100` characters
  - `email`: required, valid email format, unique
  - `password`: required, min `6` characters
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Citizen registered successfully",
    "data": {
      "token": "<jwt_token>",
      "user": {
        "_id": "6756a1b2c3d4e5f678901234",
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "role": "citizen",
        "createdAt": "2026-12-09T08:50:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Missing/invalid name, email, or password
  - `409 Conflict` — An account with this email already exists

---

### `POST /api/auth/login`
Authenticate an existing user (`citizen`, `official`, or `admin`).

- **Auth:** Public
- **Request Body (`application/json`):**
  ```json
  {
    "email": "aarav@example.com",
    "password": "Password123"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "<jwt_token>",
      "user": {
        "_id": "6756a1b2c3d4e5f678901234",
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "role": "citizen",
        "createdAt": "2026-12-09T08:50:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Missing email or password
  - `401 Unauthorized` — Invalid email or password

---

### `GET /api/auth/me`
Fetch the currently authenticated user's profile.

- **Auth:** Required (`citizen`, `official`, `admin`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "User profile fetched successfully",
    "data": {
      "user": {
        "_id": "6756a1b2c3d4e5f678901234",
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "role": "citizen",
        "createdAt": "2026-12-09T08:50:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `401 Unauthorized` — Missing, invalid, or expired token

---

## 5. Complaint Management Endpoints (`/api/complaints`)

### `POST /api/complaints`
Submit a new lake pollution complaint. Supports either `application/json` or `multipart/form-data` (for uploading a photo).

- **Auth:** Required (`citizen`, `official`, `admin`)
- **Content-Type:** `multipart/form-data` (when uploading an image file) or `application/json`
- **Fields:**
  - `lakeName` (string, required, min 2 chars)
  - `category` (string, required, one of the 6 complaint categories)
  - `description` (string, required, min 10 chars)
  - `location` (string, required, min 2 chars)
  - `image` (file, optional, only in `multipart/form-data` — JPEG/PNG/WebP, max 5 MB)
  - `imageUrl` (string, optional, only in `application/json` if referencing a valid `http://`, `https://`, or `/uploads/` URL)
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Complaint submitted successfully",
    "data": {
      "complaint": {
        "_id": "6756a999c3d4e5f678905678",
        "citizen": {
          "_id": "6756a1b2c3d4e5f678901234",
          "name": "Aarav Sharma",
          "email": "aarav@example.com",
          "role": "citizen"
        },
        "lakeName": "Bellandur Lake",
        "category": "Sewage discharge",
        "description": "Untreated sewage entering near the south inlet channel",
        "location": "Bellandur South Gate, Bengaluru",
        "imageUrl": "/uploads/complaint-1765270000000-a1b2c3d4e5f6.png",
        "status": "Pending",
        "assignedTo": null,
        "remarks": "",
        "createdAt": "2026-12-09T08:51:00.000Z",
        "updatedAt": "2026-12-09T08:51:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Validation failure, unsupported file type, or file exceeds 5 MB
  - `401 Unauthorized` — Missing or invalid JWT

---

### `GET /api/complaints/my`
List all complaints submitted by the currently logged-in user (newest first).

- **Auth:** Required (`citizen`, `official`, `admin`)
- **Optional Query Parameters:**
  - `status`: `Pending` | `In Progress` | `Resolved`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Your complaints fetched successfully",
    "data": {
      "count": 1,
      "complaints": [
        {
          "_id": "6756a999c3d4e5f678905678",
          "lakeName": "Bellandur Lake",
          "category": "Sewage discharge",
          "description": "Untreated sewage entering near the south inlet channel",
          "location": "Bellandur South Gate, Bengaluru",
          "imageUrl": "",
          "status": "Pending",
          "assignedTo": null,
          "remarks": "",
          "createdAt": "2026-12-09T08:51:00.000Z",
          "updatedAt": "2026-12-09T08:51:00.000Z"
        }
      ]
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid `status` filter
  - `401 Unauthorized` — Missing or invalid JWT

---

### `GET /api/complaints`
List complaints for officials and administrators.
- **Admins** see all complaints across the platform.
- **Officials** see complaints assigned to them or awaiting assignment (`assignedTo: null`), or strictly their own assigned queue when `?assignedToMe=true`.

- **Auth:** Required (`official`, `admin`)
- **Optional Query Parameters:**
  - `status`: `Pending` | `In Progress` | `Resolved`
  - `category`: one of the 6 valid categories
  - `lakeName`: case-insensitive partial match
  - `assignedToMe`: `true` (for officials)
  - `assignedTo`: `<officialUserId>` or `unassigned` (for admins)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Complaints fetched successfully",
    "data": {
      "count": 1,
      "complaints": [
        {
          "_id": "6756a999c3d4e5f678905678",
          "citizen": {
            "_id": "6756a1b2c3d4e5f678901234",
            "name": "Aarav Sharma",
            "email": "aarav@example.com",
            "role": "citizen"
          },
          "lakeName": "Bellandur Lake",
          "category": "Sewage discharge",
          "description": "Untreated sewage entering near the south inlet channel",
          "location": "Bellandur South Gate, Bengaluru",
          "imageUrl": "/uploads/complaint-1765270000000-a1b2c3d4e5f6.png",
          "status": "Pending",
          "assignedTo": null,
          "remarks": "",
          "createdAt": "2026-12-09T08:51:00.000Z",
          "updatedAt": "2026-12-09T08:51:00.000Z"
        }
      ]
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid filter parameter
  - `401 Unauthorized` — Missing or invalid JWT
  - `403 Forbidden` — Citizen attempting to access this endpoint

---

### `GET /api/complaints/:id`
Fetch details for a single complaint. Citizens may only view complaints they created; officials and admins may view any complaint.

- **Auth:** Required (`citizen` owner, `official`, `admin`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Complaint fetched successfully",
    "data": {
      "complaint": {
        "_id": "6756a999c3d4e5f678905678",
        "citizen": {
          "_id": "6756a1b2c3d4e5f678901234",
          "name": "Aarav Sharma",
          "email": "aarav@example.com",
          "role": "citizen"
        },
        "lakeName": "Bellandur Lake",
        "category": "Sewage discharge",
        "description": "Untreated sewage entering near the south inlet channel",
        "location": "Bellandur South Gate, Bengaluru",
        "imageUrl": "",
        "status": "In Progress",
        "assignedTo": {
          "_id": "6756a2b3c3d4e5f678909999",
          "name": "Kaveri Officer",
          "email": "official@lakeguard.local",
          "role": "official"
        },
        "remarks": "Field inspection team dispatched",
        "createdAt": "2026-12-09T08:51:00.000Z",
        "updatedAt": "2026-12-09T08:55:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid MongoDB ObjectId
  - `403 Forbidden` — Citizen requesting another user's complaint
  - `404 Not Found` — Complaint does not exist

---

### `PATCH /api/complaints/:id/status`
Update complaint resolution status and add/update official remarks.
If the complaint is already assigned to a specific official, only that assigned official or an admin may update it.

- **Auth:** Required (`official`, `admin`)
- **Request Body (`application/json`):**
  ```json
  {
    "status": "In Progress",
    "remarks": "Field inspection team dispatched to Bellandur South Gate"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Complaint status updated successfully",
    "data": {
      "complaint": {
        "_id": "6756a999c3d4e5f678905678",
        "status": "In Progress",
        "remarks": "Field inspection team dispatched to Bellandur South Gate",
        "updatedAt": "2026-12-09T08:55:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid complaint ID or status value
  - `403 Forbidden` — Citizen attempting status update, or official updating another official's assigned complaint
  - `404 Not Found` — Complaint does not exist

---

### `PATCH /api/complaints/:id/assign`
Assign a complaint to a user with the `official` role.

- **Auth:** Required (`admin`)
- **Request Body (`application/json`):**
  ```json
  {
    "assignedTo": "6756a2b3c3d4e5f678909999"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Complaint assigned successfully",
    "data": {
      "complaint": {
        "_id": "6756a999c3d4e5f678905678",
        "status": "Pending",
        "assignedTo": {
          "_id": "6756a2b3c3d4e5f678909999",
          "name": "Kaveri Officer",
          "email": "official@lakeguard.local",
          "role": "official"
        }
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid complaint/user ID or target user does not have `official` role
  - `403 Forbidden` — Non-admin user attempting assignment
  - `404 Not Found` — Complaint or target user not found

---

## 6. Admin Endpoints (`/api/admin`)

### `GET /api/admin/stats`
Retrieve overall platform statistics for the admin dashboard.

- **Auth:** Required (`admin`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Admin statistics fetched successfully",
    "data": {
      "totalComplaints": 12,
      "unassignedComplaints": 3,
      "complaintsByStatus": {
        "Pending": 5,
        "In Progress": 4,
        "Resolved": 3
      },
      "complaintsByCategory": {
        "Plastic and solid waste": 4,
        "Sewage discharge": 3,
        "Water contamination": 2,
        "Dead fish or aquatic life": 1,
        "Illegal dumping": 2,
        "Other environmental concerns": 0
      },
      "complaintsByLake": [
        { "lakeName": "Bellandur Lake", "count": 5 }
      ],
      "totalUsers": 18,
      "usersByRole": {
        "citizen": 14,
        "official": 3,
        "admin": 1
      },
      "recentComplaints": []
    }
  }
  ```
- **Error Responses:**
  - `401 Unauthorized`
  - `403 Forbidden` — Citizens or officials

---

### `GET /api/admin/users`
List all users (password hashes are never returned).

- **Auth:** Required (`admin`)
- **Optional Query Parameters:**
  - `role`: `citizen` | `official` | `admin`
  - `search`: case-insensitive match on `name` or `email`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Users fetched successfully",
    "data": {
      "count": 2,
      "users": [
        {
          "_id": "6756a1b2c3d4e5f678901234",
          "name": "Aarav Sharma",
          "email": "aarav@example.com",
          "role": "citizen",
          "createdAt": "2026-12-09T08:50:00.000Z"
        }
      ]
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid `role` query filter
  - `401 Unauthorized` — Missing or invalid JWT
  - `403 Forbidden` — Citizens or officials

---

### `PATCH /api/admin/users/:id/role`
Update a user's role (`citizen`, `official`, or `admin`). Admins cannot demote their own account.

- **Auth:** Required (`admin`)
- **Request Body (`application/json`):**
  ```json
  {
    "role": "official"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "User role updated successfully",
    "data": {
      "user": {
        "_id": "6756a1b2c3d4e5f678901234",
        "name": "Aarav Sharma",
        "email": "aarav@example.com",
        "role": "official",
        "createdAt": "2026-12-09T08:50:00.000Z"
      }
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` — Invalid user ID, invalid role, or self-demotion attempt
  - `403 Forbidden` — Non-admin user
  - `404 Not Found` — User not found

---

## 7. Image Storage & Deployment Limitations

- Uploaded complaint photos are currently handled by Multer (`backend/middleware/uploadMiddleware.js`) and configured through `backend/config/storage.js`.
- **Allowed types:** JPEG (`.jpg`, `.jpeg`), PNG (`.png`), WebP (`.webp`).
- **Maximum size:** `5 MB` (configurable via `MAX_IMAGE_SIZE_MB`).
- **Serving path:** Local files are stored in `backend/uploads/` and served at `http://<backend-host>/uploads/<filename>`.
- **Deployment limitation:** Ephemeral filesystems on PaaS hosts (Render, Railway, Heroku, serverless containers) wipe local disk directories on restarts or redeployments. For production persistence, extend `backend/config/storage.js` with a cloud storage adapter (such as Cloudinary or AWS S3) and update `STORAGE_PROVIDER`.

---

## 8. React + Axios Integration Guide

```javascript
// src/api/client.js
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("lakeguard_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("lakeguard_token");
    }
    return Promise.reject(error);
  }
);

export default api;
```

### Example: Submitting a Complaint with an Optional Photo

```javascript
export const submitComplaint = async ({
  lakeName,
  category,
  description,
  location,
  imageFile,
}) => {
  const formData = new FormData();
  formData.append("lakeName", lakeName);
  formData.append("category", category);
  formData.append("description", description);
  formData.append("location", location);
  if (imageFile) {
    formData.append("image", imageFile);
  }

  // Do not manually set Content-Type; Axios sets the multipart boundary automatically
  const { data } = await api.post("/complaints", formData);
  return data;
};
```

### Example: Displaying Uploaded Images in React

```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const resolveImageSrc = (imageUrl) => {
  if (!imageUrl) return "";
  return imageUrl.startsWith("/uploads/")
    ? `${API_BASE_URL}${imageUrl}`
    : imageUrl;
};
```

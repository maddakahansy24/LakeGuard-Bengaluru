# LakeGuard Bengaluru — API Reference

Base URL (local): `http://localhost:5000/api`  
Production API: `https://lakeguard-bengaluru-api.onrender.com/api`

All protected endpoints require:
`Authorization: Bearer <JWT_TOKEN>`

Responses use a JSON envelope with `success`, `message`, and (when applicable) `data`. Exact validation/error messages are returned by the API.

## Authentication

### POST /auth/register
Public citizen registration.

Request JSON:
```json
{ "name": "Sample Citizen", "email": "citizen@example.com", "password": "minimum-six-characters" }
```
The public registration route always assigns the `citizen` role; a role supplied by the client is ignored.

Success: HTTP 201; returns `data.token` and `data.user` (`_id`, `name`, `email`, `role`, `createdAt`).

Validation: name at least 2 characters; email required; password at least 6 characters. Existing email returns HTTP 409.

### POST /auth/login
Public login.

Request JSON:
```json
{ "email": "citizen@example.com", "password": "your-password" }
```
Success: HTTP 200; returns JWT and user profile. Missing fields return 400; invalid credentials return 401.

### GET /auth/me
Authenticated. Returns the current user's profile (without password).

## Complaints

All complaint routes require authentication.

### POST /complaints
Authenticated user submits a complaint.

Request: `multipart/form-data` is supported; optional image field name is `image`. JSON requests may provide an optional `imageUrl`.

Required fields:
- `lakeName`: string, at least 2 characters
- `category`: one of the categories below
- `description`: string, at least 10 characters
- `location`: string, at least 2 characters

Categories:
- Plastic and solid waste
- Sewage discharge
- Water contamination
- Dead fish or aquatic life
- Illegal dumping
- Other environmental concerns

Success: HTTP 201; returns the created complaint, initially with status `Pending`. Image uploads accept JPEG/JPG, PNG, and WebP; configured maximum size is 5 MB.

### GET /complaints/my
Authenticated. Returns complaints submitted by the current user, newest first.

Optional query:
- `status`: `Pending`, `In Progress`, or `Resolved`

### GET /complaints
Official or admin only. Returns complaints newest first.

Optional query parameters:
- `status`: `Pending`, `In Progress`, `Resolved`
- `category`: one of the supported complaint categories
- `lakeName`: case-insensitive lake-name search
- `assignedToMe=true`: for officials, restrict to complaints assigned to the current official
- `assignedTo=unassigned` or a valid user ObjectId: admin assignment filter

Officials see complaints assigned to them or currently unassigned. Admins can query all complaints.

### GET /complaints/:id
Authenticated. Returns one complaint. Citizens can access only their own complaint; officials and admins can access complaint records.

### PATCH /complaints/:id/status
Official or admin only.

Request JSON:
```json
{ "status": "In Progress", "remarks": "Inspection scheduled" }
```
Allowed statuses: `Pending`, `In Progress`, `Resolved`. `remarks` is optional and must be a string. An official cannot update a complaint assigned to another official.

### PATCH /complaints/:id/assign
Admin only.

Request JSON:
```json
{ "assignedTo": "OFFICIAL_USER_OBJECT_ID" }
```
The API also accepts `officialId` as the field name. The target user must exist and have role `official`.

## Administration

All admin endpoints require an authenticated admin account.

### GET /admin/stats
Returns total complaints, unassigned complaints, counts by status/category/lake, total users, users by role, and the five most recent complaints.

### GET /admin/users
Returns users without password hashes.

Optional query parameters:
- `role`: `citizen`, `official`, or `admin`
- `search`: case-insensitive name/email search

### PATCH /admin/users/:id/role
Updates a user's role.

Request JSON:
```json
{ "role": "official" }
```
Allowed roles: `citizen`, `official`, `admin`. An admin cannot demote their own account.

## Utility endpoints

### GET /health
Full URL: `/api/health`. Public health check returning API status, database connection state, environment, uptime, and timestamp.

### GET /
Public root endpoint with a welcome message and health endpoint path.

## Roles and access summary

| Capability | Citizen | Official | Admin |
|---|---:|---:|---:|
| Register/login | Yes | Login (account role assigned administratively) | Login (account role assigned administratively) |
| Submit complaint | Yes | Authenticated route is available | Authenticated route is available |
| View own complaints | Yes | Yes | Yes |
| View complaint queue | No | Yes (assigned/unassigned visibility rules) | Yes |
| Update complaint status/remarks | No | Yes (subject to assignment rule) | Yes |
| Assign complaint to official | No | No | Yes |
| View admin statistics/users | No | No | Yes |
| Change user roles | No | No | Yes |

## Authentication and error handling notes

- Protected routes use JWT bearer authentication.
- Passwords are stored as hashes; password fields are excluded from profile responses.
- Public registration creates citizen accounts only.
- Common HTTP statuses include 400 (validation/bad input), 401 (missing/invalid/expired token or invalid credentials), 403 (role/ownership restriction), 404 (record not found), and 409 (duplicate registration email).
- Never place passwords, JWT secrets, database connection strings, or Cloudinary credentials in documentation, screenshots, or source control.

## Source of truth

This reference was prepared from the current `main` branch route and controller implementation in:
- `backend/routes/authRoutes.js`
- `backend/routes/complaintRoutes.js`
- `backend/routes/adminRoutes.js`
- `backend/controllers/authController.js`
- `backend/controllers/complaintController.js`
- `backend/controllers/adminController.js`
- `backend/server.js`

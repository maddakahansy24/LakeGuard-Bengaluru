# Database Design — LakeGuard Bengaluru

## 1. Overview

LakeGuard Bengaluru uses MongoDB as its database to store user information and lake pollution complaints.

For the MVP, the application consists of two main collections:

1. Users
2. Complaints

## 2. Users Collection

| Field | Data Type | Description |
|---|---|---|
| name | String | User's full name |
| email | String | User's email address |
| password | String | Hashed password |
| role | String | Citizen, Official or Admin |
| createdAt | Date | Account creation date |

## 3. Complaints Collection

| Field | Data Type | Description |
|---|---|---|
| citizen | ObjectId | Reference to the citizen's user ID |
| lakeName | String | Name of the affected lake |
| category | String | Type of pollution |
| description | String | Details of the complaint |
| location | String | Location of the pollution |
| imageUrl | String | Reference to the uploaded photograph |
| status | String | Pending, In Progress or Resolved |
| assignedTo | ObjectId | Reference to the assigned official's user ID |
| remarks | String | Official's comments |
| createdAt | Date | Complaint submission date |

## 4. Database Relationships

The Users and Complaints collections have a one-to-many relationship.

- One citizen can submit multiple complaints.
- Each complaint belongs to one citizen.
- The citizen field in the Complaints collection stores the corresponding User ObjectId.

## 5. Complaint Status

The application supports three complaint statuses:

- Pending
- In Progress
- Resolved

## 6. Security and Data Management

- Passwords must be stored using secure hashing.
- User roles determine access permissions.
- Complaint records must be linked to the correct citizen.
- Citizens must not access other users' private account information.

## 7. Image Storage

For the MVP, the imageUrl field stores a photograph reference or URL. The actual image-storage service will be decided during implementation.

## 8. Implementation Note

This is the proposed database structure for the LakeGuard Bengaluru MVP. The development team may refine the schema based on implementation requirements.

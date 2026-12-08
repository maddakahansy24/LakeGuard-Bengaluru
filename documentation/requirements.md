## Target Users & Roles

| User | Who are they? | What can they do? |
| :--- | :--- | :--- |
| **Citizen** | Person living near or visiting a lake | Register, report pollution, track complaints |
| **Official** | Authorized complaint-handling user | View complaints, update status, add remarks |
| **Admin** | Application administrator | Manage users, assign complaints, view statistics |

# Functional Requirements — LakeGuard Bengaluru

### 1. User Authentication
- FR01: The system shall allow citizens to register using their name, email and password.
- FR02: The system shall allow registered users to log in securely.
- FR03: The system shall identify users based on their assigned roles.
- FR04: The system shall restrict access to features according to user roles.

### 2. Citizen Module
- FR05: Citizens shall be able to submit lake pollution complaints.
- FR06: Citizens shall be able to select a lake and pollution category.
- FR07: Citizens shall be able to enter a description and location.
- FR08: Citizens shall be able to attach a photograph.
- FR09: Citizens shall be able to view their submitted complaints.
- FR10: Citizens shall be able to track complaint status.

### 3. Official Module
- FR11: Officials shall be able to view submitted complaints.
- FR12: Officials shall be able to review complaint details and photographs.
- FR13: Officials shall be able to update complaint status.
- FR14: Officials shall be able to add remarks.

### 4. Admin Module
- FR15: Admins shall be able to view all complaints.
- FR16: Admins shall be able to manage user accounts.
- FR17: Admins shall be able to assign complaints to officials.
- FR18: Admins shall be able to view complaint statistics.

### 5. Complaint Management
- FR19: Every complaint shall have a unique ID.
- FR20: Every complaint shall have a creation date.
- FR21: The complaint shall have one of three statuses: Pending, In Progress or Resolved.

# Non-Functional Requirements

1. **Security:** Passwords must be securely hashed and protected routes must use authentication.
2. **Authorization:** Users must only access features permitted by their roles.
3. **Performance:** The application should respond to normal user requests within a reasonable time.
4. **Usability:** The interface should be simple and understandable.
5. **Reliability:** The application should handle invalid inputs and errors without crashing.
6. **Maintainability:** The source code should be organized into reusable components and modules.
7. **Compatibility:** The application should work on commonly used modern desktop and mobile browsers.
8. **Data Integrity:** Complaint information must be stored consistently and linked to the correct user.
9. **Privacy:** Users should not be able to access other citizens' private account information.

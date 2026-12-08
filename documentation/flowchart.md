# LakeGuard Bengaluru – Application Flowchart

## User Flow

```text
Start
  ↓
Open LakeGuard Bengaluru
  ↓
Login / Register (Citizen, Official, Admin)
  ↓
View Role-Based Dashboard
  ↓
┌───────────────────────────────────────────────────┐
│ Citizen: Report Lake Pollution / Track Complaint  │
│ Official: View Complaints / Update Status & Notes │
│ Admin: Manage Users / Assign Complaints / Stats   │
└───────────────────────────────────────────────────┘
  ↓
Process Request (Express.js REST API)
  ↓
Update Database (MongoDB)
  ↓
Display Updated Status & Dashboard
  ↓
End
```


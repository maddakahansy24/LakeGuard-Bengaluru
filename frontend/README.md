# LakeGuard Bengaluru — Frontend

React + Vite + Tailwind CSS client for **LakeGuard Bengaluru**, a Smart Lake Pollution Reporting and Monitoring Platform.

## Tech Stack

- **React 19** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM** (`BrowserRouter`, role-guarded `ProtectedRoute`)
- **Axios** (JWT Bearer interceptor + 401 session cleanup)
- **Lucide React** (icons)
- **Oxlint** (linting)

## Environment Setup

Copy `.env.example` to `.env` before starting the dev server:

```bash
cp .env.example .env
```

Default local variables:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_IMAGE_BASE_URL=http://localhost:5000
```

`vite.config.js` also configures dev proxies for `/api` and `/uploads` to `http://localhost:5000`.

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server on http://localhost:5173
npm run lint     # Run oxlint across src/
npm run build    # Build production bundle into dist/
npm run preview  # Preview production bundle locally
```

## Role Portals

- **Citizen (`/citizen`):** Report lake pollution with searchable Bengaluru lake selection, categories, location details, optional photo upload (JPEG/PNG/WebP up to 5 MB), status filtering, and full complaint detail inspection.
- **Official (`/official`):** Filter and search complaints queue, toggle assigned cases (`Mine Only`), inspect evidence photos, and update resolution status (`Pending`, `In Progress`, `Resolved`) with remarks.
- **Admin (`/admin`):** Monitor KPI and category/lake/user analytics, assign complaints to officials, inspect/update complaint statuses, and manage user roles.

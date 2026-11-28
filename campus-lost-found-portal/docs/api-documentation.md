# REST API Documentation — Campus Lost and Found Portal

Base URL: `/api`

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new student account (`name`, `email`, `studentId`, `phone`, `password`). |
| `POST` | `/api/auth/login` | Public | Authenticate user and set `HttpOnly` JWT cookie + return bearer `token`. |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie. |
| `POST` | `/api/auth/forgot-password` | Public | Dispatch password recovery assistance notice. |
| `GET` | `/api/auth/bootstrap-status` | Public | Check whether initial administrator setup is still open. |
| `POST` | `/api/auth/bootstrap-admin` | Public (1-time) | Create first admin account; locks permanently once an admin exists. |
| `GET` | `/api/auth/me` | Required | Return authenticated user profile. |

## Items (`/api/items`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/items` | Public | Search, filter (`search`, `category`, `location`, `type`, `status`), sort (`newest`/`oldest`), and paginate (`page`, `limit`). |
| `GET` | `/api/items/stats` | Public | Live database counters for home page KPIs. |
| `GET` | `/api/items/locations` | Public | Active campus location options. |
| `GET` | `/api/items/my-reports` | Required | List items reported by the logged-in user. |
| `POST` | `/api/items/check-duplicates` | Required | Check potential duplicate reports by name similarity, category, location, and date. |
| `GET` | `/api/items/:id` | Public | Retrieve full item details and similar category items. |
| `POST` | `/api/items` | Required | Create a lost or found report (`multipart/form-data` with optional `image` JPG/PNG/WebP up to 5 MB). |
| `PUT` | `/api/items/:id` | Owner / Admin | Update report details (subject to status rules). |
| `DELETE` | `/api/items/:id` | Owner / Admin | Delete eligible report listing. |

## Claims & Recovery (`/api/claims`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/claims` | Required | Submit ownership verification claim (`itemId`, `description`, `verificationDetails`). Prevents duplicates and self-claims. |
| `GET` | `/api/claims/my` | Required | List claims submitted by current user (filterable by `status`). |
| `GET` | `/api/claims/received` | Required | List incoming claims on items reported by current user. |
| `PATCH` | `/api/claims/:id/review` | Owner / Admin | Approve or reject a pending claim (`status`: `Approved` \| `Rejected`). |
| `PATCH` | `/api/claims/items/:itemId/return` | Owner / Admin | Confirm recovery and set item status to `Returned`. |

## Admin Console (`/api/admin`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/analytics` | Admin | Real database aggregations for Chart.js dashboards. |
| `GET` | `/api/admin/users` | Admin | List all registered campus users. |
| `PATCH` | `/api/admin/users/:id` | Admin | Update user role or active/suspended status. |
| `GET` | `/api/admin/items` | Admin | List all item reports for moderation. |
| `PATCH` | `/api/admin/items/:id/status` | Admin | Update item status (`Open`, `Claim Pending`, `Claimed`, `Returned`, `Closed`). |
| `DELETE` | `/api/admin/items/:id` | Admin | Remove any inappropriate listing. |
| `GET` | `/api/admin/claims` | Admin | List all claims across the portal. |
| `POST` | `/api/admin/locations` | Admin | Add a new campus location option. |
| `DELETE` | `/api/admin/locations/:id` | Admin | Remove a campus location option. |

## User Profile & Notifications

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/dashboard` | Required | Aggregated user KPIs, reports, claims, and recent alerts. |
| `GET` | `/api/users/profile` | Required | Get current user profile. |
| `PUT` | `/api/users/profile` | Required | Update `name`, `phone`, `department`. |
| `PUT` | `/api/users/change-password` | Required | Verify `currentPassword` and update to `newPassword`. |
| `GET` | `/api/notifications` | Required | List user's in-app notifications. |
| `PATCH` | `/api/notifications/:id/read` | Required | Mark a single notification as read. |
| `PATCH` | `/api/notifications/read-all` | Required | Mark all user notifications as read. |

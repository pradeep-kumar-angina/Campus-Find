# Automated API & Postman Verification Evidence

Executed against live Express REST API on 2026-11-28T09:01:26.669Z.

| # | Test Case | Method | Endpoint | Expected | Actual | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Successful User Registration | `POST` | `/auth/register` | 201 | 201 | PASS |
| 2 | Duplicate Email Registration | `POST` | `/auth/register` | 409 | 409 | PASS |
| 3 | Successful Login | `POST` | `/auth/login` | 200 | 200 | PASS |
| 4 | Login With Incorrect Password | `POST` | `/auth/login` | 401 | 401 | PASS |
| 5 | Unauthorized Access Without Token | `GET` | `/users/dashboard` | 401 | 401 | PASS |
| 6 | Create Lost Item | `POST` | `/items` | 201 | 201 | PASS |
| 7 | Retrieve All Items | `GET` | `/items?page=1&limit=9&sort=newest` | 200 | 200 | PASS |
| 8 | Retrieve Particular Item | `GET` | `/items/3abf3006bb5f405f295ff716` | 200 | 200 | PASS |
| 9 | Search and Filter Items | `GET` | `/items?search=Dell&category=Electronics&location=Laboratory&type=lost` | 200 | 200 | PASS |
| 10 | Update Authorized Item | `PUT` | `/items/3abf3006bb5f405f295ff716` | 200 | 200 | PASS |
| 11 | Delete Authorized User Item | `DELETE` | `/items/8f3b82426bc16d10997b93d8` | 200 | 200 | PASS |
| 12 | Submit Ownership Claim | `POST` | `/claims` | 201 | 201 | PASS |
| 13 | Prevent Duplicate Claim | `POST` | `/claims` | 409 | 409 | PASS |
| 14 | Approve Claim as Admin | `PATCH` | `/claims/c4adc5acfe9df951e36f0e95/review` | 200 | 200 | PASS |
| 15 | Reject Claim as Admin | `PATCH` | `/claims/34b7ffa7c9cf3ad2643fe6f7/review` | 200 | 200 | PASS |
| 16 | Normal User Blocked From Admin API | `GET` | `/admin/analytics` | 403 | 403 | PASS |

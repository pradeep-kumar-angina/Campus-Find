# Viva Preparation Guide — Campus Lost and Found Portal
**Student Level:** Second-Year B.Tech Computer Science (Sai University, Chennai)

---

## 1. Core Technology Concepts (Simple Explanations)

- **HTML5, CSS3, and Vanilla JavaScript:** HTML defines page structure (`<header>`, `<main>`, `<form>`), CSS styles layout and responsiveness (Flexbox, Grid, media queries), and Vanilla JavaScript adds interactivity (`fetch()`, DOM updates, validation) directly in the browser without external frameworks like React.
- **Node.js:** A JavaScript runtime built on Chrome's V8 engine that lets us run JavaScript on the server side to handle HTTP requests, files, and databases.
- **Express.js:** A minimal web framework for Node.js that simplifies routing (`app.get`, `app.post`), middleware chaining, and returning JSON responses.
- **MongoDB & Mongoose:** MongoDB is a NoSQL document database storing JSON-like BSON records. Mongoose is an Object Data Modeling (ODM) library that adds schemas, data types, validation rules, and indexes on top of MongoDB.
- **REST API:** Representational State Transfer — a convention where resources (`/api/items`, `/api/claims`) are manipulated using standard HTTP methods (`GET` read, `POST` create, `PUT/PATCH` update, `DELETE` remove) and JSON payloads.
- **CRUD:** Create, Read, Update, Delete — the four fundamental operations on persistent database records.
- **JWT (JSON Web Token):** A signed compact token (`header.payload.signature`) issued at login so the server can verify who the user is on subsequent requests without storing session state in memory.
- **bcrypt (`bcryptjs`):** A one-way cryptographic password hashing algorithm with per-password random salts and configurable work factor (`12` rounds), ensuring plain passwords are never stored in the database.
- **Middleware:** Functions executed between receiving an HTTP request and sending a response (e.g., `authenticate`, `requireAdmin`, `uploadItemImage`, `errorHandler`).
- **Authentication vs. Authorization:**
  - *Authentication* verifies **who you are** (login email + password -> JWT).
  - *Authorization* verifies **what you are allowed to do** (e.g., only `role === 'admin'` can access `/api/admin/*`, and only the item's `reporterId` or an admin can edit/delete an item).
- **Three.js:** A JavaScript 3D library built over WebGL that renders scenes, cameras, lights, PBR materials, and procedural 3D meshes (`THREE.Group`) in the browser.

---

## 2. How Key Workflows Operate in This Project

1. **Frontend–Backend Communication:**
   Every page uses `apiRequest()` in `frontend/js/api.js` (wrapping browser `fetch()` with `credentials: 'include'` and `X-Requested-With: XMLHttpRequest`). Backend Express routes process the request, interact with Mongoose/MongoDB, and return `{ success: true/false, ... }` JSON.
2. **Image Uploads (`Multer`):**
   `report-item.html` submits a `FormData` object. `uploadMiddleware.js` validates file MIME type (`image/jpeg`, `image/png`, `image/webp`) and 5 MB max size, generates a safe UUID filename, and saves it inside `backend/uploads/`.
3. **Claim Management Workflow:**
   User submits verification proof -> `POST /api/claims` checks that the claimant is not the reporter and hasn't already claimed the item (enforced by composite unique index `(itemId, claimantId)`) -> sets item status to `Claim Pending` and notifies the reporter -> Owner or Admin calls `PATCH /api/claims/:id/review` (`Approved` or `Rejected`) -> notifies claimant -> once collected, item is marked `Returned`.
4. **Duplicate-Item Alerts:**
   When typing in `report-item.html`, `POST /api/items/check-duplicates` compares token similarity (`computeNameSimilarity`), category, campus location, and 14-day date proximity against active items and displays possible matches without deleting or auto-merging records.
5. **Deployment:**
   The backend is deployed on Render (`npm start` -> `node server.js`) connected to a cloud MongoDB Atlas cluster via `MONGODB_URI`, with secrets injected as Render Environment Variables.

---

## 3. Likely Viva Questions & Model Answers

1. **Q: Why did you hash passwords with bcrypt instead of encrypting them?**  
   **A:** Hashing is one-way; even if the database is compromised, original passwords cannot be decrypted. During login, `bcrypt.compare()` hashes the entered password with the stored salt and checks for a match.
2. **Q: How do you prevent a normal student from deleting another student's item or opening the Admin Console?**  
   **A:** On the backend, `authMiddleware.js` verifies the JWT, `itemController.js` checks `existing.reporterId === req.user.id || req.user.role === 'admin'`, and `adminRoutes.js` runs `requireAdmin` which returns HTTP `403 Forbidden` if `req.user.role !== 'admin'`.
3. **Q: How do you prevent duplicate claims on the same item?**  
   **A:** Both in application logic (`findClaimByItemAndClaimant`) and at the database level via a composite unique index `{ itemId: 1, claimantId: 1 }` in `Claim.js`.
4. **Q: How did you prevent XSS (Cross-Site Scripting) in Vanilla JS?**  
   **A:** User-supplied text is sanitized on the backend (`sanitizePlainText`) and always escaped with `escapeHtml()` on the frontend before rendering into HTML templates.
5. **Q: Why does Three.js use procedural `THREE.Group` models instead of large `.glb` files?**  
   **A:** Procedural geometry loads instantaneously with zero extra network requests, works offline, and stays fast across laptops and mobile devices.

---

## 4. Quick Code Modifications an Examiner Might Ask You to Demonstrate

1. **Add a new Item Category (e.g., `"Sports Gear"`):**
   Add `'Sports Gear'` to `ITEM_CATEGORIES` in `backend/utils/constants.js` and `CATEGORIES` in `frontend/js/config.js`.
2. **Change Pagination Limit from 9 to 6 items per page:**
   Update `limit: 9` to `limit: 6` in `frontend/js/items.js` (`initBrowsePage`).
3. **Require a Minimum Description Length of 20 Characters:**
   Update `description.length < 10` to `< 20` in `backend/controllers/itemController.js` and `frontend/js/items.js`.

# Sai University, Chennai — Official Project Report Draft
**Programme:** B.Tech Computer Science (2026–2027)  
**School:** School of Computing and Data Science  
**Project Title:** Campus Lost and Found Portal  
**Project Type:** Individual Web Technology Project  

*(Note: Place this content into the prescribed Sai University cover page and certificate template if supplied by your department.)*

---

## 1. Cover Page
- **Title:** Campus Lost and Found Portal
- **Institution:** Sai University, Chennai
- **School:** School of Computing and Data Science
- **Programme:** B.Tech Computer Science
- **Academic Year:** 2026–2027

## 2. Certificate / Declaration
*(Insert the prescribed Sai University bonafide certificate and student declaration page here.)*

## 3. Abstract
The **Campus Lost and Found Portal** is a full-stack web application developed for Sai University, Chennai to replace fragmented email chains and physical notice boards with a centralized, searchable, and verifiable digital recovery platform. Built with HTML5, CSS3, Vanilla JavaScript ES6+, Three.js, and Chart.js on the frontend, and Node.js, Express.js, and MongoDB/Mongoose on the backend, the portal provides secure JWT authentication, image uploads, smart duplicate-item alerts, ownership claim verification, in-app notifications, and an administrator analytics console.

## 4. Introduction
On a university campus, students frequently misplace personal belongings such as laptops, backpacks, ID cards, water bottles, keys, and textbooks across libraries, laboratories, cafeterias, and hostels. Without a dedicated recovery system, found items often remain unclaimed at different security desks while owners have no structured way to search or verify ownership.

## 5. Problem Statement
Existing informal channels (broadcast emails, messaging groups, and manual registers) lack structured search, category/location filtering, duplicate matching, ownership verification records, and recovery analytics.

## 6. Objectives
1. Provide a responsive, accessible web portal for reporting lost and found campus items.
2. Enforce secure user authentication (`bcryptjs` + JWT `HttpOnly` cookies) and role-based access control (`user` and `admin`).
3. Support keyword search, multi-criteria filtering, sorting, and pagination backed by database queries.
4. Detect potential duplicate reports automatically using name similarity, category, location, and date.
5. Implement a verifiable ownership claim workflow with notifications and recovery status tracking.
6. Provide administrators with real-time Chart.js analytics and moderation controls.

## 7. Existing System and Proposed System
- **Existing System:** Manual logbooks at campus reception/security desks and unstructured social group messages. High risk of duplicate posts, missed matches, and unverified handovers.
- **Proposed System:** Centralized REST API + database portal with photographic evidence, automated duplicate alerts, structured claim verification details, audit trails, and role-based moderation.

## 8. Software and Hardware Requirements
- **Hardware:** Dual-core CPU or higher, 4 GB RAM minimum, 500 MB free disk space, modern browser with WebGL support (software fallback supported).
- **Software:** Node.js v20+, npm, MongoDB Atlas (or local persistent store for offline testing), modern web browser (Chrome/Firefox/Edge/Safari), Git, Postman.

## 9. Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+ Modules), Three.js, Chart.js.
- **Backend:** Node.js, Express.js, Helmet, express-rate-limit, CORS, Multer, Nodemailer.
- **Database:** MongoDB Atlas + Mongoose ODM.
- **Security:** `bcryptjs` (12 salt rounds), JSON Web Tokens (`jsonwebtoken`), `HttpOnly` cookies + CSRF header verification, input sanitization.

## 10. System Architecture
Three-tier modular architecture:
1. **Presentation Tier (`frontend/`):** 11 semantic HTML5 pages styled with modular CSS3 and powered by Vanilla JS ES6+ modules (`api.js`, `auth.js`, `three-scene.js`, `items.js`, `claims.js`, `admin.js`).
2. **Application Tier (`backend/`):** Express REST API organized into `routes/`, `controllers/`, `middleware/`, `models/`, and `utils/`.
3. **Data Tier (`MongoDB Atlas`):** Collections `users`, `items`, `claims`, `notifications`, and `locations` connected via Mongoose ODM.

## 11. Use-Case Diagram
- **Guest:** View home page & 3D showcase, browse/search/filter items, inspect item details, register, log in.
- **Registered Student:** All guest actions + report lost/found item, upload photo, view duplicate alerts, submit ownership claim, review claims on own reports, mark item returned, manage profile, read notifications.
- **Administrator:** All student actions + view analytics charts, approve/reject any claim, update any item status, moderate/delete inappropriate listings, suspend/activate users, manage campus locations.

## 12. Data Flow Diagram (Level 0 & Level 1)
- **Level 0:** User/Admin <-> Campus Lost & Found Portal <-> MongoDB Database & File Storage (`uploads/`).
- **Level 1:**
  - Auth Flow -> `POST /api/auth/register|login` -> `bcrypt` + `JWT` -> `users` collection.
  - Item Reporting -> `POST /api/items` -> `multer` validation + duplicate check -> `items` collection.
  - Claim Flow -> `POST /api/claims` -> duplicate claim guard -> `claims` & `notifications` collections -> `PATCH /api/claims/:id/review` -> updates `items.status`.

## 13. Database Design & ER Diagram
- **User (`users`):** `_id`, `name`, `email` (unique), `studentId` (unique), `phone`, `passwordHash`, `role` (`user`|`admin`), `department`, `isActive`, `timestamps`.
- **Item (`items`):** `_id`, `itemName`, `category`, `description`, `listingType` (`lost`|`found`), `campusLocation`, `dateLostOrFound`, `imageUrl`, `reporterId` (FK -> User), `status` (`Open`|`Claim Pending`|`Claimed`|`Returned`|`Closed`), `timestamps`.
- **Claim (`claims`):** `_id`, `itemId` (FK -> Item), `claimantId` (FK -> User), `description`, `verificationDetails`, `status` (`Pending`|`Approved`|`Rejected`), `adminResponse`, `reviewedBy`, `reviewedAt`, `timestamps`. Composite unique index on `(itemId, claimantId)`.
- **Notification (`notifications`):** `_id`, `userId` (FK -> User), `title`, `message`, `type`, `relatedItemId`, `isRead`, `timestamps`.
- **Location (`locations`):** `_id`, `name` (unique), `buildingCode`, `isActive`, `timestamps`.

## 14. Frontend Implementation
All 11 frontend pages use pure HTML5, CSS3, and Vanilla JS ES6+ without frontend frameworks. The home page integrates a procedural Three.js scene (`three-scene.js`) modeling 7 campus items (`backpack`, `headphones`, `smartphone`, `keys`, `books`, `water bottle`, `laptop`) using `THREE.Group`, `RoomEnvironment` PBR reflections, mouse parallax, raycasting click-to-filter, and software-WebGL pacing.

## 15. Backend Implementation
Express server (`backend/app.js` & `server.js`) mounts Helmet security headers, CORS, cookie-parser, rate limiters, static uploads, and 6 modular route groups (`/api/auth`, `/api/items`, `/api/claims`, `/api/admin`, `/api/users`, `/api/notifications`).

## 16. Database Implementation
Mongoose schemas enforce field validation, enums, unique constraints, and text/compound indexes. `backend/scripts/seed.js` seeds 12 realistic Sai University demonstration items clearly flagged as demonstration records.

## 17. API Documentation
Refer to `docs/api-documentation.md` for the complete REST endpoint matrix.

## 18. Screenshots
*(Capture screenshots from the running application at `http://localhost:3000` and save them in `docs/screenshots/` before final PDF export.)*

## 19. Testing and Postman Evidence
*(Refer to `postman/collection.json` and `docs/test-evidence.md` generated from automated execution of all 16 test cases.)*

## 20. Deployment Details
- **Database:** MongoDB Atlas M0 Cluster (`MONGODB_URI` stored in environment variables).
- **Application Hosting:** Render Web Service running `node server.js` from `campus-lost-found-portal/backend`.

## 21. Results
The completed portal supports end-to-end item reporting, photo uploads, live duplicate matching, multi-criteria filtering, claim verification, real-time notifications, and database-driven Chart.js analytics.

## 22. Limitations
- Email delivery requires optional SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`); when unconfigured, notifications remain available in-app.
- Duplicate detection uses lexical token similarity and metadata heuristics rather than computer-vision image matching.

## 23. Future Enhancements
- University Single Sign-On (OAuth2 / Google Workspace) integration.
- Automated QR code sticker generation for student laptops and IDs.
- Push notifications via Web Push / Service Workers.

## 24. Conclusion
The Campus Lost and Found Portal fulfills all functional, security, and usability objectives for Sai University, Chennai, delivering a reliable and visually engaging platform for campus property recovery.

## 25. References
1. MDN Web Docs — HTML5, CSS3, Fetch API, and ES6 Modules.
2. Express.js Official Documentation (`https://expressjs.com/`).
3. Mongoose ODM Documentation (`https://mongoosejs.com/`).
4. Three.js Documentation (`https://threejs.org/docs/`).
5. Chart.js Documentation (`https://www.chartjs.org/docs/`).

## 26. AI Assistance Disclosure
In accordance with academic integrity guidelines, AI coding assistance was used during architecture scaffolding, UI/CSS styling, Three.js procedural geometry setup, and documentation drafting. All code, API endpoints, database schemas, and test cases were reviewed, tested, and verified by the student author.

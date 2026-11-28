# Campus Lost and Found Portal — Sai University, Chennai

**Institution:** Sai University, Chennai  
**School:** School of Computing and Data Science  
**Programme:** B.Tech Computer Science (2026–2027)  
**Project Type:** Individual Web Technology Project  

A full-stack, database-driven web portal featuring a cinematic dark navy 3D interface (`#0D131F` / `#111925` / `#202B3C` with `#527DA8` ambient lighting) that enables Sai University students and administrators to report lost or found belongings, detect potential duplicate listings automatically, submit ownership verification claims, and monitor live recovery analytics.

---

## Key Features

- **Interactive 3D Hero Stage (Three.js):** Features a focal Black Backpack alongside Wireless Headphones, Student ID Card, Metallic Keys, Smartphone, and Books with soft spotlight shadows, blue rim lighting, mouse parallax, click-to-filter raycasting, reduced-motion handling, and a static fallback.
- **Transparent Blurred Navbar & Quick Search Drawer:** Includes Home, Browse Items, Report Lost, Report Found, My Claims, About Us, quick search toggle, unread notifications badge, and account profile access.
- **Live Campus Statistics & Gallery:** Displays database-backed total, lost, found, and recovered counters (`GET /api/items/stats`) and a filterable item gallery supporting keyword search, category tabs, campus location, listing type, reported date filtering, and sorting.
- **Duplicate Alert Detection & Secure Uploads:** Surfaces potential matches while reporting lost or found items and accepts image uploads with MIME/size validation.
- **Role-Based Dashboards & Moderation:** Student and Administrator workspaces with a collapsible dark sidebar, Chart.js analytics, claim status filtering, and destructive-action confirmation dialogs.

---

## Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+ Modules), Three.js, Chart.js (`Space Grotesk`, `Manrope`, `JetBrains Mono`)
- **Backend:** Node.js, Express.js, REST API architecture
- **Database:** MongoDB Atlas + Mongoose ODM (with automatic persistent local JSON store fallback when `MONGODB_URI` is unset)
- **Security & Auth:** JWT authentication, `HttpOnly` secure cookies, `bcryptjs` password hashing, role-based middleware, Helmet security headers, express-rate-limit, CORS, Multer file validation
- **Testing & Deployment:** Postman collection, Git/GitHub, Render + MongoDB Atlas

---

## Project Structure

```
campus-lost-found-portal/
  frontend/
    index.html, login.html, register.html, dashboard.html, report-item.html,
    browse-items.html, item-details.html, claims.html, admin.html, profile.html, notifications.html
    css/ (style.css, auth.css, dashboard.css, responsive.css, animations.css)
    js/ (config.js, api.js, auth.js, main.js, dashboard.js, items.js, claims.js, admin.js, notifications.js, profile.js, three-scene.js, validation.js)
    assets/ (images/, icons/)
  backend/
    config/ (env.js, db.js, localStore.js, repository.js)
    controllers/ (authController.js, itemController.js, claimController.js, adminController.js, userController.js, notificationController.js)
    middleware/ (authMiddleware.js, adminMiddleware.js, errorMiddleware.js, uploadMiddleware.js)
    models/ (User.js, Item.js, Claim.js, Notification.js, Location.js)
    routes/ (authRoutes.js, itemRoutes.js, claimRoutes.js, adminRoutes.js, userRoutes.js, notificationRoutes.js)
    utils/ (constants.js, validators.js, mailer.js)
    scripts/seed.js
    app.js, server.js, package.json, .env.example
  postman/ (collection.json, environment.json)
  docs/ (api-documentation.md, project-report.md, viva-guide.md)
```

---

## Local Installation & Running

1. **Install dependencies:**
   ```bash
   cd campus-lost-found-portal/backend
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set `MONGODB_URI` to your MongoDB Atlas connection string (or leave unset to use the local JSON store) and `JWT_SECRET` to a random 32+ character string.
3. **Seed demonstration items (12 sample records):**
   ```bash
   npm run seed
   ```
4. **Start the portal server:**
   ```bash
   npm start
   ```
   Open `http://localhost:5000` (or port `3000` if configured in `.env`).
5. **Administrator Access:**
   Use **Admin Login** on `/login.html` (initial setup unlocks automatically if no admin user exists yet in the connected database).

---

## Deployment on Render

1. Push the repository to GitHub (never commit `.env`).
2. Create a new **Web Service** on Render pointing to `campus-lost-found-portal/backend`.
3. Set Build Command: `npm install` and Start Command: `npm start`.
4. Add Environment Variables in Render Dashboard (`MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`).
5. Deploy and verify `/api/health`.

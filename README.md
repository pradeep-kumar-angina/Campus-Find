# 🎓 Sai University — Campus Lost & Found Portal

> Lost something? Found something? Reconnect belongings with their owners.

![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-REST_API-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-F7DF1E?logo=javascript&logoColor=black)
![Postman](https://img.shields.io/badge/Postman-API_Testing-FF6C37?logo=postman&logoColor=white)
![Render](https://img.shields.io/badge/Render-Deployment-46E3B7?logo=render&logoColor=black)

## 🌐 Live Website

**[Open Campus Lost & Found Portal](https://campus-find-t5ge.onrender.com/index.html)**

The hosted service may take a little time to respond after a period of inactivity.

## 📖 Project Overview

The Campus Lost & Found Portal is a full-stack web application developed for Sai University. It helps students report missing belongings, share information about found items and submit ownership claims in one place.

Instead of searching through group messages or notice boards, students can browse item listings, search by keywords and filter relevant reports. Administrators can review ownership claims and manage campus records. The aim is to make recovering lost belongings easier, more organized and secure.

## ✨ Key Features

### Student Features
- Register and log in securely.
- Report lost and found items with descriptions, locations, dates and optional images.
- Browse, search and filter item listings.
- Update or delete personal item reports.
- Submit ownership claims with verification details.
- Track claim status and view notifications.

### Administrator Features
- View dashboard analytics and manage users and listings.
- Review submitted claims and approve or reject them.
- Manage campus locations and monitor item status.

### Security Features
- Password hashing using bcryptjs.
- JWT authentication and cookie-based sessions.
- Role-based access and ownership checks.
- Input validation, rate limiting and security headers.
- Cross-origin request verification for cookie-authenticated changes.
- Duplicate email and claim prevention.

## 🛠️ Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend portal | HTML5, CSS3, JavaScript |
| Startup and tooling | TypeScript, tsx, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Local preview storage | Persistent JSON fallback |
| Authentication | JWT, bcryptjs, cookie-parser |
| Image uploads | Multer |
| Charts | Chart.js |
| API testing | Postman |
| Deployment | Render |
| Version control | Git and GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Student or Administrator] --> B[Web Portal]
    B --> C[Express REST API]
    C --> D[Authentication and Validation]
    D --> E[Controllers and Repository]
    E --> F[(MongoDB Atlas)]
    E -. Local preview fallback .-> G[(JSON Store)]
    E --> H[Item Image Uploads]
```

## 📂 Project Structure

```text
project-root/
├── server.ts
├── package.json
├── .env.example
├── campus-lost-found-portal/
│   ├── backend/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── utils/
│   │   ├── uploads/
│   │   └── app.js
│   ├── frontend/
│   │   ├── assets/
│   │   ├── css/
│   │   ├── index.html
│   │   ├── dashboard.html
│   │   ├── browse-items.html
│   │   ├── claims.html
│   │   └── admin.html
│   └── docs/
└── src/
```

## 🚀 Run Locally

Install a current Node.js LTS release and npm. Open a terminal in the outer project folder containing `server.ts` and `package.json`.

```bash
npm install
```

Create a `.env` file in that folder using `.env.example` as a template. Configure your own values:

```env
PORT=3000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
ADMIN_SETUP_CODE=your_private_setup_code
```

Use a strong JWT secret and a valid MongoDB database user. Configure Atlas network access for your environment. Optional SMTP settings are listed in `.env.example`.

Start the application:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The project supports a local JSON storage fallback for preview when MongoDB is unavailable. Check server logs to confirm that MongoDB is connected when testing database integration.

## 🔌 REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a student |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/items` | Browse and search items |
| GET | `/api/items/:id` | Retrieve an item |
| GET | `/api/items/my-reports` | Retrieve personal reports |
| POST | `/api/items` | Create an item report |
| PUT | `/api/items/:id` | Update an item |
| DELETE | `/api/items/:id` | Delete an item |
| POST | `/api/claims` | Submit a claim |
| GET | `/api/claims/my` | Retrieve personal claims |
| PATCH | `/api/claims/:id/review` | Review a claim |
| GET | `/api/admin/analytics` | Retrieve admin analytics |
| GET | `/api/admin/claims` | Retrieve all claims as admin |
| GET | `/api/admin/users` | Retrieve users as admin |

Protected requests require authentication and appropriate permissions. For cookie-authenticated modifying requests in Postman, enable the cookie jar and send `X-Requested-With: XMLHttpRequest`.

## 🗄️ Database Design

| Model | Purpose |
| --- | --- |
| User | Student and administrator accounts |
| Item | Lost and found reports |
| Claim | Ownership requests and review status |
| Location | Campus locations |
| Notification | User notifications |

Items are linked to their reporters. Claims are linked to the relevant item and claimant. Claim reviews record the decision and reviewer details.

## 🧪 Postman API Testing

The project was manually tested against the Render deployment using a collection of 16 core requests and one additional admin claims request.

| No. | Test case | Expected HTTP status |
| --- | --- | --- |
| 01 | Successful registration | 201 |
| 02 | Duplicate email registration | 409 |
| 03 | Successful login | 200 |
| 04 | Incorrect password | 401 |
| 05 | Unauthenticated access | 401 |
| 06 | Create lost item | 201 |
| 07 | Retrieve all items | 200 |
| 08 | Retrieve particular item | 200 |
| 09 | Search and filter items | 200 |
| 10 | Update own item | 200 |
| 11 | Submit claim | 201 |
| 12 | Prevent duplicate claim | 409 |
| 13 | Normal user blocked from admin API | 403 |
| 14 | Approve claim | 200 |
| 15 | Reject claim | 200 |
| 16 | Delete authorized user item | 200 |
| 17 | Retrieve all claims as admin | 200 |

Manual testing confirmed successful item creation, update, claim submission, claim approval, admin claim retrieval and item deletion, as well as duplicate email prevention. The table describes expected results, not a certified automated test run. Keep the final response screenshots and verify any remaining cases before claiming a complete pass.

## ☁️ Deployment on Render

The application is hosted on Render with MongoDB Atlas for database storage.

For a new deployment, connect your GitHub repository to a Render web service, use `npm install` as the build command and `npm start` as the start command for the outer project. Configure environment variables privately in Render, including the database URI, JWT secret and appropriate CORS origin. Render supplies the service port.

Local uploaded images may require persistent storage or an external storage service for durability across deployments.

## 🔒 Repository Safety

Never commit `.env` files, real passwords, database credentials, JWT secrets, admin setup codes, session cookies or authentication tokens. Exclude `node_modules`, private local database records and personal uploads from public repositories. Review exported Postman files and screenshots before sharing.

## 🎯 Learning Outcomes

This project demonstrates full-stack development, REST API design, CRUD operations, database integration, authentication, authorization, API testing and cloud deployment. It applies these concepts to a practical problem faced by university students.

## 🔮 Future Enhancements

- Email and mobile notifications for matching reports.
- Improved item matching and search suggestions.
- QR-based item identification and recovery tracking.
- Persistent cloud image storage.
- Automated integration tests for the complete claim workflow.

## 🎓 Academic Project

**Institution:** Sai University  
**Programme:** B.Tech — Full Stack Development Project

Built to make campus life simpler, one recovered belonging at a time.

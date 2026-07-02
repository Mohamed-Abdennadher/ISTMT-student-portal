<div align="center">

# 🎓 ISTMT Student Portal

**Institut Supérieur des Technologies Médicales de Tunis**

A full-stack student management platform with a mobile app, admin panel, and REST API — fully Dockerized.

[![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react&logoColor=black)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Project Structure](#-project-structure)
- [Quick Start with Docker](#-quick-start-with-docker)
- [Manual Setup (without Docker)](#-manual-setup-without-docker)
- [API Endpoints](#-api-endpoints)
- [Environment Variables](#-environment-variables)
- [Tech Stack](#-tech-stack)

---

## 🔍 Overview

The ISTMT Student Portal is a comprehensive university management system composed of three modules:

| Module　　　　　　 | Description                                                                    | Technology              |
| --------------------| --------------------------------------------------------------------------------| -------------------------|
| **📱 Mobile App**　| Student-facing app for registration, grades, absences, schedules, reclamations | React Native + Expo     |
| **🖥️ Admin Panel** | Back office web dashboard for administrators                                   | React + Vite + Tailwind |
| **⚙️ Backend API**　| RESTful API powering both frontends                                            | Express.js + MySQL      |

**Default admin :** admin0001 **pass :** admin
### Key Features

- 📝 **Online Registration** — students submit documents, admins review & approve
- 📅 **Timetable** — view weekly schedule by group and specialty
- 📊 **Results & Grades** — semester results with DS, exam, TP scores
- 🚫 **Absence Tracking** — view absences, submit justification with documents
- 📚 **Course Resources** — download PDFs and materials per subject
- 📖 **Library Catalog** — search and browse available books
- 📢 **Announcements** — university-wide news and urgent alerts
- 📩 **Reclamations** — submit complaints with file attachments
- 🪪 **Student Card** — digital student card with QR code

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Docker Compose Network                │
│                                                         │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────┐  │
│  │   MySQL 8.0  │  │  Node.js API  │  │ Vite + React │  │
│  │   istmt-db   │──│ istmt-backend │──│istmt-backoff.│  │
│  │   :3306      │  │   :5000       │  │   :5173      │  │
│  └──────────────┘  └───────┬───────┘  └──────────────┘  │
│                            │                             │
└────────────────────────────┼─────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │  📱 Mobile App  │
                    │  (Expo / Phone) │
                    └─────────────────┘
```

---

## 📂 Project Structure

```
remix_-istmt-portal/
├── docker-compose.yml           # Orchestrates all services
├── .env.docker                  # Docker environment variables
│
├── database/
│   └── init.sql                 # MySQL schema (auto-runs on first boot)
│
├── backend/
│   ├── Dockerfile               # Node.js Alpine container
│   ├── server.js                # Express entry point
│   ├── config/
│   │   └── db.js                # MySQL connection pool (env-driven)
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   └── routes/
│       ├── auth.js              # Login / token generation
│       ├── students.js          # Student profile & card
│       ├── inscriptions.js      # Registration workflow
│       ├── schedules.js         # Timetable
│       ├── results.js           # Grades & results
│       ├── absences.js          # Absence tracking & justification
│       ├── courses.js           # Course resources
│       ├── library.js           # Library catalog
│       ├── reclamation.js       # Complaints system
│       ├── announcements.js     # News & alerts
│       └── admin.js             # Admin-only operations
│
├── frontend/
│   ├── back_office_web/         # Admin Panel (React + Vite + Tailwind)
│   │   ├── Dockerfile
│   │   ├── vite.config.ts
│   │   └── src/
│   │       ├── pages/           # Dashboard, SignIn, etc.
│   │       ├── components/      # Reusable UI components
│   │       └── services/
│   │           └── api.ts       # HTTP client for backend
│   │
│   └── front_office_mobile/     # Student Mobile App (React Native + Expo)
│       ├── App.js
│       └── src/
│           ├── screens/         # All app screens
│           ├── components/      # Shared UI components
│           └── services/
│               └── api.js       # HTTP client for backend
```

---

## 🐳 Quick Start with Docker

> **Prerequisites:** [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)

### 1. Start all services
```bash
docker-compose --env-file .env.docker up --build
```

### 2. Access the services

| Service | URL |
|---------|-----|
| 🖥️ Admin Panel | [http://localhost:5173](http://localhost:5173) |
| ⚙️ Backend API | [http://localhost:5000/api/health](http://localhost:5000/api/health) |
| 🗄️ MySQL | `localhost:3306` |

### 3. Run the mobile app
```bash
cd frontend/front_office_mobile
npm install
npx expo start
```
Scan the QR code with **Expo Go** on your phone.

> **Note:** Update the IP address in `frontend/front_office_mobile/src/services/api.js` to match your PC's local IP if testing on a physical device.

### Docker Commands

```bash
# Stop containers (keep data)
docker-compose --env-file .env.docker down

# Stop + wipe database
docker-compose --env-file .env.docker down -v

# Rebuild a single service
docker-compose --env-file .env.docker up --build istmt-backend

# View logs
docker-compose --env-file .env.docker logs -f istmt-backend
```

---

## 🛠️ Manual Setup (without Docker)

### Prerequisites
- Node.js 22+
- MySQL 8.0 (or MariaDB 10.4+)

### 1. Database
```sql
-- Import the schema into your local MySQL
mysql -u root -p < database/init.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env    # Configure DB credentials
npm install
npm start               # Runs on port 5000
```

### 3. Admin Panel
```bash
cd frontend/back_office_web
npm install
npm run dev             # Runs on port 5173
```

### 4. Mobile App
```bash
cd frontend/front_office_mobile
npm install
npx expo start
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/login` | Login with matricule + password | ❌ |
| `GET` | `/api/students/me` | Get current student profile | ✅ |
| `GET` | `/api/students/me/card` | Get digital student card | ✅ |
| `GET` | `/api/inscriptions/me` | Get registration status | ✅ |
| `POST` | `/api/inscriptions` | Submit registration | ✅ |
| `POST` | `/api/inscriptions/documents` | Upload registration document | ✅ |
| `GET` | `/api/schedules/me` | Get student's timetable | ✅ |
| `GET` | `/api/results/me` | Get grades & results | ✅ |
| `GET` | `/api/absences/me` | Get absences list | ✅ |
| `POST` | `/api/absences/:id/justificatifs` | Submit absence justification | ✅ |
| `GET` | `/api/courses/me` | Get course resources | ✅ |
| `GET` | `/api/library` | Browse library catalog | ✅ |
| `GET` | `/api/announcements` | Get announcements | ✅ |
| `GET` | `/api/reclamations/me` | Get student's reclamations | ✅ |
| `POST` | `/api/reclamations` | Submit a reclamation | ✅ |
| `GET` | `/api/admin/dossiers` | List all registration dossiers | ✅ 🔒 |
| `POST` | `/api/admin/dossiers/:id/review` | Approve/reject a dossier | ✅ 🔒 |
| `GET` | `/api/health` | Health check | ❌ |

> ✅ = Requires JWT token &nbsp;&nbsp; 🔒 = Admin only

---

## ⚙️ Environment Variables

### Backend

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | API server port | `5000` |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3309` |
| `DB_USER` | MySQL user | `root` |
| `DB_PASSWORD` | MySQL password | _(empty)_ |
| `DB_NAME` | Database name | `istmt_db` |
| `JWT_SECRET` | JWT signing secret | — |

### Docker (`.env.docker`)

| Variable | Description |
|----------|-------------|
| `MYSQL_ROOT_PASSWORD` | MySQL root password for the container |
| `MYSQL_DATABASE` | Database to create on first boot |
| `VITE_API_URL` | Backend URL for the web admin proxy |

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Mobile** | React Native 0.81, Expo 54, React Navigation 7 |
| **Web** | React 19, Vite 6, Tailwind CSS 4, Radix UI, Framer Motion |
| **Backend** | Node.js 22, Express 4, JWT, Multer, bcrypt |
| **Database** | MySQL 8.0 |
| **DevOps** | Docker, Docker Compose |

---

<div align="center">

Made with ❤️ for ISTMT students

</div>

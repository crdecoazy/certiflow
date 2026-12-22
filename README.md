<<<<<<< HEAD
# CertiFlow: Smart College Certification Verification Portal

CertiFlow is a comprehensive, blockchain-backed student management and credentialing system. It manages the entire lifecycle of a student's academic identity—from initial secure registration via Email OTP verification to course alignment and grievance handling, all the way through to graduation and tamper-proof blockchain credentialing.

---

## Architecture Overview

CertiFlow is structured into **individual decoupled Frontend and Backend services**:

```
CertiFlow (Root Monorepo)
├── backend/                       # Port 5000 (REST API & WebSocket ws://localhost:5000/ws)
│   ├── data/                      # Persistent JSON/SQLite relational storage (certiflow_db.json)
│   ├── src/
│   │   ├── server.js              # Express HTTP + Native WebSocket server
│   │   ├── config.js              # Environment settings & JWT config
│   │   ├── database.js            # Relational database CRUD engine
│   │   ├── seed.js                # Database initialization script
│   │   ├── services/
│   │   │   ├── blockchainService.js # SHA-256 cryptographic hashing & block ledger
│   │   │   ├── pdfService.js        # PDFKit vector certificate compiler with QR codes
│   │   │   ├── otpService.js        # Email OTP generation & Nodemailer dispatcher
│   │   │   └── websocketService.js  # Real-time WebSocket push event hub
│   │   └── routes/                # Auth, Students, Courses, Grievances, Certificates, Blockchain, Verifier
│   ├── .env                       # Backend local configuration
│   └── package.json
│
├── frontend/                      # Port 3000 (Next.js 14 + React + Tailwind CSS)
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.jsx           # Dual-Plate Split-Screen Login & Self-Registration
│   │   │   ├── student/           # Student Dashboard, Grievances, Digital Wallet
│   │   │   ├── admin/             # Admin Command Center, Student Roster, Helpdesk Queue, Issuance, Blockchain
│   │   │   └── verify/            # Public Verifier (Webcam QR, PDF Drag & Drop SHA-256, Cert ID)
│   │   ├── components/            # GuidedTour, Auth, Student, Admin, Verifier, Common
│   │   ├── context/               # AuthContext (JWT & Tour) & NotificationContext (Live Toasts)
│   │   └── lib/                   # API client, WebSocket client, Tour step configurations
│   ├── .env                       # Frontend local configuration
│   └── package.json
│
├── .env                           # Root environment configuration
├── package.json                   # Root monorepo orchestration scripts
└── README.md                      # Comprehensive developer guide
```

---

## Key Features

- **Dual-Plate Authentication**: Full-browser split-screen login interface with quick role switcher (Admin / Student), self-registration, and email OTP verification modal.
- **Strict Visual Design System**: Professional white & blue color palette (`#0F172A`, `#1E40AF`, `#2563EB`, `#F8FAFC`), universal Inter typography, **zero emojis**, unified Lucide icon pack, and interlocking geometric shield logo.
- **Interactive Guided Tour Wizard**: Dynamic role-based walkthrough (Admin / Student / Verifier) with darkened/blurred backdrop overlay, blue spotlight ring, and viewport-aware tooltips.
- **Student Academic Portal**:
  - Profile & Course Mapping (Enrolled degree, GPA, assigned classes, semester progress bar)
  - Grievance Ticketing System ("Raise Complaint" modal with category mapping)
  - Digital Wallet (Tamper-proof certificate vault, vector PDF download, blockchain proof badge)
- **Admin Helpdesk & Issuance Console**:
  - Student Roster CRUD interface (Add, Edit, Delete, Reassign Courses)
  - Grievance Resolution Queue (inspect complaints, reassign courses inline in database, trigger real-time webhooks)
  - Single & Drag-and-Drop CSV Batch Certificate Issuance
  - Blockchain Ledger Explorer & Certificate Revocation Protocol
- **Public Verifier Portal (No Login Required)**:
  - Live Webcam & Smartphone QR Code Scanner (`html5-qrcode`)
  - Drag-and-drop PDF Document SHA-256 Hash Matching
  - Certificate ID Search
  - Cryptographic Proof Card with Confetti Celebration

---

## Quick Start

### 1. Install Dependencies
```bash
# Install root, backend, and frontend packages
npm run install:all
```

### 2. Run Locally (Concurrent Backend & Frontend)
```bash
npm run dev
# Backend starts on http://localhost:5000 (WebSocket on ws://localhost:5000/ws)
# Frontend starts on http://localhost:3000
```

### 3. Run Individually (Separate Terminals)
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev
```

---

## Default Credentials & Clean Database

The database is initialized in a **clean slate** with all sample/demo data removed so you can enter all records manually.

| Role | Username / Email | Password | Access Portal |
|------|------------------|----------|---------------|
| **Administrator** | `admin` or `admin@certiflow.edu` | `admin@123` | [http://localhost:3000](http://localhost:3000) |
| **Student** | *Create via Self-Registration with OTP* | *User Created* | [http://localhost:3000](http://localhost:3000) |
| **Public Verifier** | *No account required* | *Public* | [http://localhost:3000/verify](http://localhost:3000/verify) |

---

## Manual Data Entry Guide

### 1. Adding Students
1. Log in as **Administrator** (`admin` / `admin@123`).
2. Go to **"Student Roster"** in the sidebar.
3. Click **"Add New Student"**, fill in the candidate's name, email, student ID, department, degree, and GPA.

### 2. Student Self-Registration (Email OTP)
1. On the login page ([http://localhost:3000](http://localhost:3000)), switch to the **"Self-Registration (Student)"** tab.
2. Enter student details and click **"Proceed to Email OTP Verification"**.
3. In local development mode, check your server console for the 6-digit OTP code, enter it in the modal, and your student account will be activated.

### 3. Issuing Certificates to the Blockchain
1. Go to **"Certificate Issuance"** (`/admin/issuance`).
2. **Single Issuance**: Choose a student candidate from the dropdown, confirm degree details, and click **"Sign, Hash & Mint to Blockchain"**.
3. **Batch CSV Issuance**: Drag and drop a CSV file containing your student records and click **"Execute Batch Blockchain Issuance"** (a downloadable CSV template is available in the UI).

---

## Blockchain Ledger & Revocation Guide

- **Ledger Audit**: Visit **"Blockchain Ledger"** (`/admin/blockchain`) to audit all mined blocks, SHA-256 hashes, transaction hashes (`0x...`), and IPFS CIDs.
- **Revocation Protocol**: Find any issued certificate and click **"Revoke Certificate"**. Enter the administrative reason. The smart contract state immediately updates to `REVOKED`, and any future public scan will flag the document as officially invalid.
- **Public Verification**: Open `/verify` and either scan the QR code from the PDF, drag and drop the PDF file, or type the Certificate ID.

---

## SMTP Email Configuration

Configure your email credentials in `backend/.env`:

Backend-generated links use the public URLs from `backend/.env`:

```ini
FRONTEND_URL=https://certiflow.ultraclg.site
BACKEND_URL=https://certiflow.ultraclg.site
DATABASE_SSL=true
```

Browser API and WebSocket connections use `frontend/.env` and are embedded during the frontend build:

```ini
NEXT_PUBLIC_API_URL=https://certiflow.ultraclg.site/api
NEXT_PUBLIC_WS_URL=wss://certiflow.ultraclg.site/ws
```

### Local Development (Default Mock Mode)
When `ENVIRONMENT=development`, all OTP security codes and certificate delivery notifications are automatically logged directly to your terminal console with zero setup.

### Live Gmail SMTP Setup
1. Enable 2-Step Verification on your Google Account.
2. Generate a 16-character [App Password](https://myaccount.google.com/apppasswords).
3. Set the following in `backend/.env`:
   ```ini
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_16_character_app_password
   SMTP_FROM="CertiFlow Portal <your_email@gmail.com>"
   ```

### AWS SES / SendGrid (Production)
```ini
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=your_ses_smtp_username
SMTP_PASS=your_ses_smtp_password
SMTP_FROM="CertiFlow Credentialing <certifications@certiflow.university.edu>"
```
=======
# certiflow
this is project of certification  mangegement
>>>>>>> 54616f11261880495364b2af46dbba091749c562

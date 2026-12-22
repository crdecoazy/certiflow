-- ==============================================================================
-- CertiFlow - PostgreSQL Relational Database Schema
-- Compatible with Aiven Cloud PostgreSQL, Supabase, Neon & Local PostgreSQL
-- ==============================================================================

-- 1. Users Collection (Admin & Student Accounts)
CREATE TABLE IF NOT EXISTS "users" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "username" VARCHAR(128) UNIQUE NOT NULL,
  "email" VARCHAR(255) UNIQUE NOT NULL,
  "fullName" VARCHAR(255) NOT NULL,
  "passwordHash" VARCHAR(255) NOT NULL,
  "role" VARCHAR(64) DEFAULT 'student',
  "isActive" BOOLEAN DEFAULT TRUE,
  "isVerified" BOOLEAN DEFAULT FALSE,
  "hasCompletedTour" BOOLEAN DEFAULT FALSE,
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 2. Student Profiles
CREATE TABLE IF NOT EXISTS "studentProfiles" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "userId" VARCHAR(128),
  "studentIdNumber" VARCHAR(128),
  "fullName" VARCHAR(255) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "department" VARCHAR(255),
  "degreeProgram" VARCHAR(255),
  "currentSemester" INTEGER DEFAULT 1,
  "gpa" NUMERIC(4, 2) DEFAULT 0.00,
  "assignedCourseId" VARCHAR(128),
  "assignedCourseCode" VARCHAR(64),
  "assignedCourseTitle" VARCHAR(255),
  "section" VARCHAR(64) DEFAULT 'Sec-A',
  "academicStatus" VARCHAR(64) DEFAULT 'ENROLLED',
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 3. Degree Programs
CREATE TABLE IF NOT EXISTS "degreePrograms" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "name" VARCHAR(255) NOT NULL,
  "code" VARCHAR(64) NOT NULL,
  "department" VARCHAR(255) NOT NULL,
  "durationYears" INTEGER DEFAULT 4,
  "totalSemesters" INTEGER DEFAULT 8,
  "totalCredits" INTEGER DEFAULT 120,
  "description" TEXT,
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 4. Courses (Linked to Degree Programs)
CREATE TABLE IF NOT EXISTS "courses" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "degreeProgramId" VARCHAR(128),
  "degreeProgramName" VARCHAR(255),
  "code" VARCHAR(64) NOT NULL,
  "title" VARCHAR(255) NOT NULL,
  "department" VARCHAR(255),
  "credits" INTEGER DEFAULT 3,
  "semester" VARCHAR(64) DEFAULT '1',
  "section" VARCHAR(64) DEFAULT 'Sec-A',
  "instructor" VARCHAR(255),
  "schedule" VARCHAR(255),
  "description" TEXT,
  "data" JSONB DEFAULT '{}'::jsonb
);

-- Ensure columns exist in case table was created earlier
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "degreeProgramId" VARCHAR(128);
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "degreeProgramName" VARCHAR(255);
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "instructor" VARCHAR(255);
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "schedule" VARCHAR(255);
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "section" VARCHAR(64) DEFAULT 'Sec-A';
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "semester" VARCHAR(64) DEFAULT '1';

-- 4. Grievance Tickets
CREATE TABLE IF NOT EXISTS "grievanceTickets" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "ticketNumber" VARCHAR(64),
  "userId" VARCHAR(128),
  "studentId" VARCHAR(128),
  "studentName" VARCHAR(255),
  "studentEmail" VARCHAR(255),
  "category" VARCHAR(128),
  "description" TEXT,
  "status" VARCHAR(64) DEFAULT 'OPEN',
  "adminNotes" TEXT,
  "resolvedAt" TIMESTAMPTZ,
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 5. Certificates
CREATE TABLE IF NOT EXISTS "certificates" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "certificateNumber" VARCHAR(128) UNIQUE NOT NULL,
  "studentId" VARCHAR(128),
  "studentName" VARCHAR(255) NOT NULL,
  "studentEmail" VARCHAR(255) NOT NULL,
  "degree" VARCHAR(255) NOT NULL,
  "department" VARCHAR(255),
  "graduationDate" VARCHAR(128),
  "gpa" VARCHAR(64),
  "sha256Hash" VARCHAR(128) UNIQUE,
  "ipfsHash" VARCHAR(128),
  "transactionHash" VARCHAR(128),
  "status" VARCHAR(64) DEFAULT 'VALID',
  "revokedAt" TIMESTAMPTZ,
  "revocationReason" TEXT,
  "qrCodeDataUrl" TEXT,
  "pdfFilename" VARCHAR(255),
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 6. Blockchain Blocks (Ledger)
CREATE TABLE IF NOT EXISTS "blockchainBlocks" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "blockNumber" INTEGER NOT NULL,
  "previousHash" VARCHAR(128) NOT NULL,
  "merkleRoot" VARCHAR(128),
  "timestamp" VARCHAR(128) NOT NULL,
  "hash" VARCHAR(128) UNIQUE NOT NULL,
  "certificateId" VARCHAR(128),
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 7. Notifications
CREATE TABLE IF NOT EXISTS "notifications" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "userId" VARCHAR(128),
  "title" VARCHAR(255) NOT NULL,
  "message" TEXT NOT NULL,
  "type" VARCHAR(64) DEFAULT 'INFO',
  "isRead" BOOLEAN DEFAULT FALSE,
  "link" VARCHAR(255),
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 8. OTP Tokens
CREATE TABLE IF NOT EXISTS "otpTokens" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "email" VARCHAR(255) NOT NULL,
  "otpCode" VARCHAR(32) NOT NULL,
  "purpose" VARCHAR(64) DEFAULT 'REGISTRATION',
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "isUsed" BOOLEAN DEFAULT FALSE,
  "data" JSONB DEFAULT '{}'::jsonb
);

-- 9. Certificate Templates & E-Signatures
CREATE TABLE IF NOT EXISTS "certificateTemplates" (
  "id" VARCHAR(128) PRIMARY KEY,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "name" VARCHAR(255) DEFAULT 'Standard Academic Credential',
  "institutionName" VARCHAR(255) DEFAULT 'SMART INSTITUTE OF TECHNOLOGY & SCIENCE',
  "institutionSubtitle" VARCHAR(255) DEFAULT 'OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL',
  "certificateTitle" VARCHAR(255) DEFAULT 'CERTIFICATE OF GRADUATION',
  "certifyText" VARCHAR(255) DEFAULT 'THIS IS TO OFFICIALLY CERTIFY THAT',
  "completionText" TEXT DEFAULT 'has successfully completed the prescribed curriculum and fulfilled all requirements for the degree of',
  "conferredText" TEXT DEFAULT 'Conferred on {date} with all rights, honors, and privileges thereunto appertaining.',
  "issuerDivision" VARCHAR(255) DEFAULT 'Office of the University Registrar & Blockchain Credentialing Division',
  "signatory1Name" VARCHAR(255) DEFAULT 'Dr. Eleanor Vance, Ph.D.',
  "signatory1Title" VARCHAR(255) DEFAULT 'Dean of Academic Affairs',
  "signatory1Signature" TEXT,
  "signatory1Type" VARCHAR(64) DEFAULT 'draw',
  "signatory2Name" VARCHAR(255) DEFAULT 'Marcus Thorne, Ed.D.',
  "signatory2Title" VARCHAR(255) DEFAULT 'University Registrar',
  "signatory2Signature" TEXT,
  "signatory2Type" VARCHAR(64) DEFAULT 'draw',
  "showSignatures" BOOLEAN DEFAULT TRUE,
  "isDefault" BOOLEAN DEFAULT TRUE,
  "data" JSONB DEFAULT '{}'::jsonb
);

-- Indexes for Fast Lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON "users" ("email");
CREATE INDEX IF NOT EXISTS idx_users_username ON "users" ("username");
CREATE INDEX IF NOT EXISTS idx_student_profiles_user_id ON "studentProfiles" ("userId");
CREATE INDEX IF NOT EXISTS idx_student_profiles_email ON "studentProfiles" ("email");
CREATE INDEX IF NOT EXISTS idx_certificates_hash ON "certificates" ("sha256Hash");
CREATE INDEX IF NOT EXISTS idx_certificates_number ON "certificates" ("certificateNumber");
CREATE INDEX IF NOT EXISTS idx_blockchain_hash ON "blockchainBlocks" ("hash");
CREATE INDEX IF NOT EXISTS idx_otp_email_purpose ON "otpTokens" ("email", "purpose");
CREATE INDEX IF NOT EXISTS idx_degree_programs_code ON "degreePrograms" ("code");
CREATE INDEX IF NOT EXISTS idx_courses_degree_id ON "courses" ("degreeProgramId");
CREATE INDEX IF NOT EXISTS idx_cert_templates_default ON "certificateTemplates" ("isDefault");

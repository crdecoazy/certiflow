const path = require('path');
const dotenv = require('dotenv');

// Ensure environment variables are loaded
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const bcrypt = require('bcryptjs');
const db = require('./database');

async function seed() {
  console.log('[Seed] Clearing all sample data and initializing fresh database...');

  // Wait for PostgreSQL pool to initialize if DATABASE_URL is configured
  if (db.pgInitPromise) {
    try {
      await db.pgInitPromise;
    } catch (e) {
      // Fallback gracefully to local JSON cache
    }
  }

  // Password Hash for Default Admin
  const adminPasswordHash = await bcrypt.hash('admin@123', 10);

  const defaultAdmin = {
    id: 'user_admin_001',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    username: 'admin',
    email: 'admin@certiflow.edu',
    fullName: 'System Administrator',
    passwordHash: adminPasswordHash,
    role: 'admin',
    isActive: true,
    isVerified: true,
    hasCompletedTour: false
  };

  // Initialize clean collections with default Admin account and all registered schema collections
  db.data = {
    users: [defaultAdmin],
    studentProfiles: [],
    degreePrograms: db.data?.degreePrograms || [],
    courses: db.data?.courses || [],
    grievanceTickets: [],
    certificates: [],
    blockchainBlocks: [],
    notifications: [],
    otpTokens: [],
    certificateTemplates: db.data?.certificateTemplates || []
  };

  db.ensureDefaultTemplate();
  db.saveLocal();

  // Sync admin user to PostgreSQL if database connection is active
  if (db.pgPool && db.isPgConnected) {
    try {
      await db.pgInsert('users', defaultAdmin);
      console.log('[Seed] Default admin account successfully synchronized to PostgreSQL database.');
    } catch (pgErr) {
      console.warn('[Seed] Warning syncing admin to PostgreSQL:', pgErr.message);
    }
  }

  console.log('[Seed] Clean database initialized successfully with empty tables!');
  console.log('----------------------------------------------------');
  console.log('DEFAULT ADMIN CREDENTIALS FOR MANUAL SETUP:');
  console.log('Username / Email: admin OR admin@certiflow.edu');
  console.log('Password:         admin@123');
  console.log('----------------------------------------------------');
}

if (require.main === module) {
  seed().then(() => process.exit(0)).catch(err => {
    console.error('[Seed Error]', err);
    process.exit(1);
  });
}

module.exports = seed;

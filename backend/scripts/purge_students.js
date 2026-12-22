const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const db = require('../src/database');

async function wipeDatabase() {
  console.log('[Wipe DB] Initializing full wipe of student and transaction data...');

  // 1. Purge local memory & json
  db.data.users = db.data.users.filter(u => u.role === 'admin');
  db.data.studentProfiles = [];
  db.data.certificates = [];
  db.data.grievanceTickets = [];
  db.data.notifications = [];
  db.data.otpTokens = [];
  db.saveLocal();
  console.log('[Wipe DB] Local JSON database wiped.');

  // 2. Purge PostgreSQL Cloud Database
  if (db.pgPool) {
    try {
      const client = await db.pgPool.connect();
      console.log('[Wipe DB] Connected to PostgreSQL Cloud Database.');

      await client.query(`DELETE FROM "studentProfiles";`);
      await client.query(`DELETE FROM "users" WHERE "role" = 'student';`);
      await client.query(`DELETE FROM "certificates";`);
      await client.query(`DELETE FROM "grievanceTickets";`);
      await client.query(`DELETE FROM "notifications";`);
      await client.query(`DELETE FROM "otpTokens";`);

      client.release();
      console.log('[Wipe DB] PostgreSQL cloud database tables successfully purged!');
    } catch (pgErr) {
      console.error('[Wipe DB] PostgreSQL purge error:', pgErr.message);
    }
  }

  console.log('\n========================================================');
  console.log('  DATABASE FULL WIPE COMPLETE');
  console.log('  - All student accounts purged');
  console.log('  - All student profiles purged');
  console.log('  - All certificates & tickets purged');
  console.log('  - Admin account (admin / admin@123) preserved');
  console.log('  - Degree programs & courses preserved');
  console.log('========================================================\n');

  process.exit(0);
}

// Give pool 1.5 seconds to establish
setTimeout(wipeDatabase, 1500);

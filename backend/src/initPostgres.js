const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('[PostgreSQL Init] Error: DATABASE_URL is not defined in backend/.env');
  process.exit(1);
}

console.log('[PostgreSQL Init] Connecting to PostgreSQL database...');
console.log(`[PostgreSQL Init] Target Database Host: ${connectionString.split('@')[1] ? connectionString.split('@')[1].split('/')[0] : 'local'}`);

// Strip query params like ?sslmode=require so pg doesn't override our rejectUnauthorized setting
const cleanedConnectionString = connectionString.split('?')[0];

const pool = new Pool({
  connectionString: cleanedConnectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    console.log('[PostgreSQL Init] Successfully connected to PostgreSQL instance.');

    // 1. Read and execute schema DDL
    const schemaSql = fs.readFileSync(path.resolve(__dirname, 'db/schema.sql'), 'utf8');
    console.log('[PostgreSQL Init] Executing schema DDL (creating tables & indexes)...');
    await client.query(schemaSql);
    console.log('[PostgreSQL Init] Tables and indexes created successfully!');

    // 2. Query created tables
    const tableRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    
    console.log('\n======================================================');
    console.log('  CERTIFLOW POSTGRESQL TABLES VERIFIED:');
    tableRes.rows.forEach((row, idx) => {
      console.log(`  [${idx + 1}] Table: "${row.table_name}"`);
    });
    console.log('======================================================\n');

    // 3. Seed Default Admin if not exists
    const adminCheck = await client.query(`SELECT "id" FROM "users" WHERE "username" = 'admin' LIMIT 1;`);
    if (adminCheck.rows.length === 0) {
      console.log('[PostgreSQL Init] Seeding default administrator account...');
      const adminPasswordHash = await bcrypt.hash('admin@123', 10);
      await client.query(`
        INSERT INTO "users" (
          "id", "createdAt", "updatedAt", "username", "email", "fullName", "passwordHash", "role", "isActive", "isVerified", "hasCompletedTour"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11
        );
      `, [
        'user_admin_001',
        new Date().toISOString(),
        new Date().toISOString(),
        'admin',
        'admin@certiflow.edu',
        'System Administrator',
        adminPasswordHash,
        'admin',
        true,
        true,
        false
      ]);
      console.log('[PostgreSQL Init] Default admin created: admin / admin@123');
    } else {
      console.log('[PostgreSQL Init] Admin user already exists in database.');
    }

    console.log('\n[PostgreSQL Init] Migration & Setup completed successfully!');
  } catch (err) {
    console.error('[PostgreSQL Init] Migration Error:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  initializeDatabase();
}

module.exports = initializeDatabase;

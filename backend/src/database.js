const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const dotenv = require('dotenv');

// Load environment variables so database can connect regardless of script entrypoint
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DB_DIR = path.resolve(__dirname, '../data');
const DB_FILE = path.join(DB_DIR, 'certiflow_db.json');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const initialSchema = {
  users: [],
  studentProfiles: [],
  degreePrograms: [],
  courses: [],
  grievanceTickets: [],
  certificates: [],
  blockchainBlocks: [],
  notifications: [],
  otpTokens: [],
  certificateTemplates: []
};

const DEFAULT_TEMPLATE = {
  id: 'default_template',
  name: 'Standard Academic Credential',
  institutionName: 'SMART INSTITUTE OF TECHNOLOGY & SCIENCE',
  institutionSubtitle: 'OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL',
  certificateTitle: 'CERTIFICATE OF GRADUATION',
  certifyText: 'THIS IS TO OFFICIALLY CERTIFY THAT',
  completionText: 'has successfully completed the prescribed curriculum and fulfilled all requirements for the degree of',
  conferredText: 'Conferred on {date} with all rights, honors, and privileges thereunto appertaining.',
  issuerDivision: 'Office of the University Registrar & Blockchain Credentialing Division',
  signatory1Name: 'Dr. Eleanor Vance, Ph.D.',
  signatory1Title: 'Dean of Academic Affairs',
  signatory1Signature: null,
  signatory1Type: 'draw',
  signatory2Name: 'Marcus Thorne, Ed.D.',
  signatory2Title: 'University Registrar',
  signatory2Signature: null,
  signatory2Type: 'draw',
  showSignatures: true,
  isDefault: true
};

class Database {
  constructor() {
    this.dbFile = DB_FILE;
    this.pgPool = null;
    this.isPgConnected = false;
    this.tableColumns = {};
    this.data = JSON.parse(JSON.stringify(initialSchema));

    // Load local cache immediately
    this.loadLocal();

    // Ensure default template exists
    this.ensureDefaultTemplate();

    // Initialize PostgreSQL connection
    this.pgInitPromise = this.initPostgres();
  }

  ensureDefaultTemplate() {
    if (!this.data.certificateTemplates || this.data.certificateTemplates.length === 0) {
      this.data.certificateTemplates = [{ ...DEFAULT_TEMPLATE, createdAt: new Date().toISOString() }];
      this.saveLocal();
    }
  }

  loadLocal() {
    try {
      if (fs.existsSync(this.dbFile)) {
        const raw = fs.readFileSync(this.dbFile, 'utf8');
        this.data = JSON.parse(raw);
        for (const key of Object.keys(initialSchema)) {
          if (!this.data[key]) {
            this.data[key] = [];
          }
        }
      } else {
        this.saveLocal();
      }
    } catch (err) {
      console.error('[DB] Error loading local JSON cache:', err.message);
      this.data = JSON.parse(JSON.stringify(initialSchema));
      this.saveLocal();
    }
  }

  saveLocal() {
    try {
      fs.writeFileSync(this.dbFile, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('[DB] Error saving local database:', err.message);
    }
  }

  save() {
    return this.saveLocal();
  }

  async initPostgres() {
    const connStr = process.env.DATABASE_URL;
    if (!connStr || (!connStr.startsWith('postgres://') && !connStr.startsWith('postgresql://'))) {
      console.log('[DB] No PostgreSQL DATABASE_URL found. Running on local JSON storage.');
      return;
    }

    try {
      const cleanConnStr = connStr.split('?')[0];
      const useDatabaseSsl = String(process.env.DATABASE_SSL).toLowerCase() === 'true';
      this.pgPool = new Pool({
        connectionString: cleanConnStr,
        ssl: useDatabaseSsl ? { rejectUnauthorized: false } : false,
        max: 10,
        idleTimeoutMillis: 30000
      });

      const client = await this.pgPool.connect();
      this.isPgConnected = true;
      console.log('[PostgreSQL] Connected successfully to cloud database instance.');

      // 1. Auto-create tables if schema file exists
      try {
        const schemaPath = path.resolve(__dirname, 'db/schema.sql');
        if (fs.existsSync(schemaPath)) {
          const schemaSql = fs.readFileSync(schemaPath, 'utf8');
          await client.query(schemaSql);
        }
      } catch (schemaErr) {
        console.warn('[PostgreSQL Schema Warning]:', schemaErr.message);
      }

      // 2. Fetch all valid column names for each table
      await this.loadTableColumns(client);

      // 3. Load all records from PostgreSQL tables into memory
      await this.syncFromPostgres(client);
      client.release();
    } catch (err) {
      console.warn('[PostgreSQL] Connection fallback to local JSON database:', err.message);
      this.isPgConnected = false;
    }
  }

  async loadTableColumns(client) {
    try {
      const tables = Object.keys(initialSchema);
      for (const table of tables) {
        const res = await client.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = 'public' AND table_name = $1;
        `, [table]);
        this.tableColumns[table] = new Set(res.rows.map(r => r.column_name));
      }
    } catch (err) {
      console.warn('[PostgreSQL Load Columns Error]:', err.message);
    }
  }

  async syncFromPostgres(client) {
    try {
      const tables = Object.keys(initialSchema);
      for (const table of tables) {
        const res = await client.query(`SELECT * FROM "${table}";`);
        if (res && res.rows) {
          // Normalize row data
          this.data[table] = res.rows.map(row => {
            const rawData = row.data && typeof row.data === 'object' ? row.data : {};
            const cleanRow = { ...row };
            delete cleanRow.data;
            return {
              ...cleanRow,
              ...rawData,
              id: String(row.id || rawData.id)
            };
          });
        }
      }
      this.saveLocal();
      console.log(`[PostgreSQL] Synced collections into memory cache.`);
      console.log(`  - Users: ${this.data.users.length}`);
      console.log(`  - Degrees: ${this.data.degreePrograms.length}`);
      console.log(`  - Courses: ${this.data.courses.length}`);
    } catch (err) {
      console.warn('[PostgreSQL Sync Warning]:', err.message);
    }
  }

  async pgInsert(collectionName, doc) {
    if (!this.pgPool || !this.isPgConnected) return;
    try {
      const docCopy = { ...doc };
      const validCols = this.tableColumns[collectionName] || new Set();

      const cols = [];
      const vals = [];

      for (const [key, value] of Object.entries(docCopy)) {
        // Only include if column actually exists in PostgreSQL table
        if (validCols.has(key)) {
          cols.push(`"${key}"`);
          vals.push(value);
        }
      }

      // Ensure data jsonb is always included if table has data column
      if (validCols.has('data') && !cols.includes('"data"')) {
        cols.push('"data"');
        vals.push(JSON.stringify(docCopy));
      }

      if (cols.length === 0) {
        cols.push('"id"', '"data"');
        vals.push(docCopy.id, JSON.stringify(docCopy));
      }

      const placeholders = vals.map((_, idx) => `$${idx + 1}`).join(', ');
      const setClauses = cols
        .filter(c => c !== '"id"' && c !== '"createdAt"')
        .map(c => `${c} = EXCLUDED.${c}`)
        .join(', ');

      const query = `
        INSERT INTO "${collectionName}" (${cols.join(', ')})
        VALUES (${placeholders})
        ON CONFLICT ("id") DO UPDATE 
        SET ${setClauses || '"updatedAt" = EXCLUDED."updatedAt"'};
      `;

      await this.pgPool.query(query, vals);
      console.log(`[PostgreSQL] Saved to "${collectionName}" with ID: ${docCopy.id}`);
    } catch (err) {
      console.error(`[PostgreSQL Insert Error] on "${collectionName}":`, err.message);
    }
  }

  async pgUpdate(collectionName, id, updates) {
    if (!this.pgPool || !this.isPgConnected) return;
    try {
      const existing = this.findById(collectionName, id) || {};
      const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
      const validCols = this.tableColumns[collectionName] || new Set();

      const setParts = [];
      const vals = [];

      for (const [key, value] of Object.entries(merged)) {
        if (key !== 'id' && validCols.has(key)) {
          setParts.push(`"${key}" = $${vals.length + 1}`);
          vals.push(value);
        }
      }

      if (validCols.has('data')) {
        setParts.push(`"data" = $${vals.length + 1}`);
        vals.push(JSON.stringify(merged));
      }

      if (setParts.length === 0) return;

      vals.push(id);
      const query = `
        UPDATE "${collectionName}"
        SET ${setParts.join(', ')}
        WHERE "id" = $${vals.length};
      `;
      await this.pgPool.query(query, vals);
      console.log(`[PostgreSQL] Updated "${collectionName}" ID: ${id}`);
    } catch (err) {
      console.error(`[PostgreSQL Update Error] on "${collectionName}":`, err.message);
    }
  }

  async pgDelete(collectionName, id) {
    if (!this.pgPool || !this.isPgConnected) return;
    try {
      await this.pgPool.query(`DELETE FROM "${collectionName}" WHERE "id" = $1;`, [id]);
      console.log(`[PostgreSQL] Deleted from "${collectionName}" ID: ${id}`);
    } catch (err) {
      console.error(`[PostgreSQL Delete Error] on "${collectionName}":`, err.message);
    }
  }

  // Generic collection operations
  find(collectionName, query = {}) {
    const list = this.data[collectionName] || [];
    return list.filter(item => {
      for (const [key, value] of Object.entries(query)) {
        if (item[key] !== value) return false;
      }
      return true;
    });
  }

  findOne(collectionName, query = {}) {
    const list = this.data[collectionName] || [];
    return list.find(item => {
      for (const [key, value] of Object.entries(query)) {
        if (item[key] !== value) return false;
      }
      return true;
    }) || null;
  }

  findById(collectionName, id) {
    const list = this.data[collectionName] || [];
    const targetId = String(id).trim();
    return list.find(item => String(item.id).trim() === targetId) || null;
  }

  insert(collectionName, document) {
    if (!this.data[collectionName]) {
      this.data[collectionName] = [];
    }
    const docWithId = {
      id: document.id || `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: document.createdAt || new Date().toISOString(),
      ...document
    };
    this.data[collectionName].push(docWithId);
    this.saveLocal();

    // Async write to PostgreSQL
    this.pgInsert(collectionName, docWithId);

    return docWithId;
  }

  update(collectionName, id, updates) {
    const list = this.data[collectionName] || [];
    const targetId = String(id).trim();
    const index = list.findIndex(item => String(item.id).trim() === targetId);
    if (index === -1) return null;

    this.data[collectionName][index] = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this.saveLocal();

    // Async write to PostgreSQL
    this.pgUpdate(collectionName, targetId, updates);

    return this.data[collectionName][index];
  }

  updateWhere(collectionName, query, updates) {
    const list = this.data[collectionName] || [];
    let updatedCount = 0;
    list.forEach((item, index) => {
      let match = true;
      for (const [key, value] of Object.entries(query)) {
        if (item[key] !== value) {
          match = false;
          break;
        }
      }
      if (match) {
        this.data[collectionName][index] = {
          ...item,
          ...updates,
          updatedAt: new Date().toISOString()
        };
        this.pgUpdate(collectionName, item.id, updates);
        updatedCount++;
      }
    });
    if (updatedCount > 0) this.saveLocal();
    return updatedCount;
  }

  delete(collectionName, id) {
    const list = this.data[collectionName] || [];
    const targetId = String(id).trim();
    const initialLength = list.length;
    this.data[collectionName] = list.filter(item => String(item.id).trim() !== targetId);
    if (this.data[collectionName].length !== initialLength) {
      this.saveLocal();
      this.pgDelete(collectionName, targetId);
      return true;
    }
    return false;
  }

  count(collectionName, query = {}) {
    return this.find(collectionName, query).length;
  }
}

const db = new Database();
module.exports = db;

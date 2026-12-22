const http = require('http');
const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');
const db = require('./database');
const seed = require('./seed');
const wsService = require('./services/websocketService');

// Route imports
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const courseRoutes = require('./routes/courseRoutes');
const degreeRoutes = require('./routes/degreeRoutes');
const grievanceRoutes = require('./routes/grievanceRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const blockchainRoutes = require('./routes/blockchainRoutes');
const verifierRoutes = require('./routes/verifierRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const server = http.createServer(app);

// Initialize WebSockets
wsService.init(server);

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Request logger
app.use((req, res, next) => {
  console.log(`[API] ${req.method} ${req.originalUrl}`);
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'HEALTHY',
    service: 'CertiFlow API Server',
    version: '1.0.0',
    environment: config.ENVIRONMENT,
    timestamp: new Date().toISOString()
  });
});

// Re-seed helper endpoint
app.post('/api/seed', async (req, res) => {
  try {
    await seed();
    res.json({ success: true, message: 'Database re-seeded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Seed failed', error: err.message });
  }
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/degrees', degreeRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/grievances', grievanceRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/blockchain', blockchainRoutes);
app.use('/api/verifier', verifierRoutes);
app.use('/api/notifications', notificationRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.url}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Auto-seed if database is empty on start
const existingUsers = db.find('users');
if (existingUsers.length === 0) {
  console.log('[Startup] No users found in database. Running initial seed...');
  seed().then(() => {
    console.log('[Startup] Seeding completed.');
  });
}

// Start Server
const PORT = config.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n========================================================`);
  console.log(`  CERTIFLOW BACKEND REST & WEBSOCKET SERVER ACTIVE     `);
  console.log(`  API: ${config.BACKEND_URL}/api                       `);
  console.log(`  WebSocket: ${config.BACKEND_URL.replace(/^http/, 'ws')}/ws`);
  console.log(`  Environment: ${config.ENVIRONMENT}                   `);
  console.log(`  Default Admin: admin / admin@123                     `);
  console.log(`========================================================\n`);
});

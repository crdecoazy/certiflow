const path = require('path');
const dotenv = require('dotenv');

// backend/.env is the canonical runtime configuration for the backend.
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requiredUrl(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`[Config] ${name} must be defined in backend/.env`);
  }
  return value.replace(/\/+$/, '');
}

module.exports = {
  PORT: process.env.PORT || 5000,
  JWT_SECRET: process.env.JWT_SECRET_KEY || process.env.JWT_SECRET || 'certiflow-ultra-secure-local-jwt-secret-key-2026',
  JWT_EXPIRES_IN: '7d',
  ENVIRONMENT: process.env.ENVIRONMENT || 'development',
  FRONTEND_URL: requiredUrl('FRONTEND_URL'),
  BACKEND_URL: requiredUrl('BACKEND_URL'),
  DATABASE_URL: process.env.DATABASE_URL || 'ticket_management',
  SMTP: {
    HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
    PORT: parseInt(process.env.SMTP_PORT || '587', 10),
    USER: process.env.SMTP_USER || 'notifications@certiflow.edu',
    PASS: process.env.SMTP_PASS || 'mock_pass',
    FROM: process.env.SMTP_FROM || 'CertiFlow Notifications <no-reply@certiflow.edu>'
  }
};

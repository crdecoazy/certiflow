const express = require('express');
const multer = require('multer');
const blockchainService = require('../services/blockchainService');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// POST /api/verifier/verify-file (PDF Document Upload Validation)
router.post('/verify-file', upload.single('document'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF certificate file to validate' });
    }

    // Compute SHA-256 of uploaded file buffer
    const sha256Hash = blockchainService.computeSHA256(req.file.buffer);
    const result = blockchainService.verifyByHash(sha256Hash);

    return res.json({
      success: true,
      sha256Hash,
      fileName: req.file.originalname,
      fileSizeBytes: req.file.size,
      ...result
    });
  } catch (error) {
    console.error('[Document Validation Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to validate uploaded document' });
  }
});

// POST /api/verifier/verify-hash (Direct SHA-256 Hash query)
router.post('/verify-hash', (req, res) => {
  try {
    const { hash } = req.body;
    if (!hash) {
      return res.status(400).json({ success: false, message: 'Cryptographic SHA-256 hash is required' });
    }

    const result = blockchainService.verifyByHash(hash);
    return res.json({ success: true, ...result });
  } catch (error) {
    console.error('[Hash Verification Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to verify cryptographic hash' });
  }
});

// POST /api/verifier/verify-qr (QR Code payload parser)
router.post('/verify-qr', (req, res) => {
  try {
    const { qrPayload } = req.body;
    if (!qrPayload) {
      return res.status(400).json({ success: false, message: 'QR payload is required' });
    }

    let certId = qrPayload.trim();

    // Check if it's a URL like http://.../verify?certId=CERT-2026-9041
    if (qrPayload.includes('certId=')) {
      const match = qrPayload.match(/certId=([^&]+)/);
      if (match) {
        certId = match[1];
      }
    } else if (qrPayload.startsWith('{')) {
      // JSON payload
      try {
        const parsed = JSON.parse(qrPayload);
        certId = parsed.certId || parsed.certificateNumber || parsed.hash;
      } catch (e) {
        // use raw string
      }
    }

    const result = blockchainService.verifyById(certId);
    return res.json({
      success: true,
      scannedPayload: qrPayload,
      extractedIdentifier: certId,
      ...result
    });
  } catch (error) {
    console.error('[QR Verification Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to verify QR payload' });
  }
});

// GET /api/verifier/:certId (Public Search by ID)
router.get('/:certId', (req, res) => {
  try {
    const { certId } = req.params;
    const result = blockchainService.verifyById(certId);
    return res.json({ success: true, ...result });
  } catch (error) {
    console.error('[Public Verify Error]', error);
    return res.status(500).json({ success: false, message: 'Verification query failed' });
  }
});

module.exports = router;

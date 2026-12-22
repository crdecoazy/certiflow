const express = require('express');
const multer = require('multer');
const db = require('../database');
const appConfig = require('../config');
const blockchainService = require('../services/blockchainService');
const pdfService = require('../services/pdfService');
const wsService = require('../services/websocketService');
const otpService = require('../services/otpService');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Helper to retrieve active certificate template settings
function getActiveTemplate() {
  const tpl = db.findOne('certificateTemplates', { isDefault: true }) || (db.find('certificateTemplates') || [])[0];
  return tpl || {
    id: 'default_template',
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
}

// Helper to issue single certificate
async function issueCertificateCore({ studentProfile, degree, major, graduationDate, cgpa, institution }) {
  const certNumber = `CERT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const template = getActiveTemplate();

  // Generate vector PDF + QR Code + SHA-256 Hash with dynamic template
  const { pdfBuffer, sha256Hash } = await pdfService.generateCertificatePDF({
    certificateNumber: certNumber,
    studentName: studentProfile.fullName,
    degree: degree || studentProfile.degreeProgram || 'Bachelor of Science',
    major: major || studentProfile.department || 'Computer Science',
    graduationDate: graduationDate || new Date().toISOString().split('T')[0],
    cgpa: cgpa || studentProfile.gpa || 3.85,
    institution: institution || template.institutionName,
    institutionSubtitle: template.institutionSubtitle,
    certificateTitle: template.certificateTitle,
    certifyText: template.certifyText,
    completionText: template.completionText,
    conferredText: template.conferredText,
    issuer: template.issuerDivision,
    signatory1Name: template.signatory1Name,
    signatory1Title: template.signatory1Title,
    signatory1Signature: template.signatory1Signature,
    signatory2Name: template.signatory2Name,
    signatory2Title: template.signatory2Title,
    signatory2Signature: template.signatory2Signature,
    showSignatures: template.showSignatures !== false
  });

  // Generate IPFS CID
  const ipfsCID = blockchainService.generateIPFSCID(sha256Hash);

  // Mine Block on Blockchain
  const block = blockchainService.mineBlock({
    certificateId: `cert_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    certificateNumber: certNumber,
    recipient: studentProfile.fullName,
    degree: degree || studentProfile.degreeProgram,
    sha256Hash,
    ipfsCID
  });

  // Record in Certificates Database
  const certRecord = db.insert('certificates', {
    certificateNumber: certNumber,
    studentId: studentProfile.id,
    userId: studentProfile.userId || null,
    studentName: studentProfile.fullName,
    studentEmail: studentProfile.email,
    studentIdNumber: studentProfile.studentIdNumber,
    degree: degree || studentProfile.degreeProgram,
    major: major || studentProfile.department,
    graduationDate: graduationDate || new Date().toISOString().split('T')[0],
    cgpa: parseFloat(cgpa || studentProfile.gpa || '3.85'),
    sha256Hash,
    ipfsCID,
    blockchainTxHash: block.txHash,
    blockNumber: block.blockNumber,
    isRevoked: false,
    revocationReason: null,
    revokedAt: null,
    issuedAt: new Date().toISOString()
  });

  // Trigger real-time notifications to all profiles
  wsService.notifyAll({
    title: 'Digital Degree Certificate Conferred',
    message: `Certificate #${certNumber} has been sealed on the blockchain for ${studentProfile.fullName} (${certRecord.degree}).`,
    type: 'CERTIFICATE_ISSUED',
    userId: studentProfile.userId || null,
    payload: { certId: certRecord.id, certificateNumber: certNumber, txHash: block.txHash, studentName: studentProfile.fullName }
  });

  // Email Notification
  await otpService.sendCertificateIssuedEmail({
    studentEmail: studentProfile.email,
    studentName: studentProfile.fullName,
    certificateNumber: certNumber,
    degree: certRecord.degree,
    pdfDownloadUrl: `${appConfig.BACKEND_URL}/api/certificates/${certRecord.id}/pdf`
  });

  return { certRecord, block };
}

// GET /api/certificates/template (Get active template)
router.get('/template', (req, res) => {
  try {
    const template = getActiveTemplate();
    return res.json({ success: true, template });
  } catch (error) {
    console.error('[Template Fetch Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve certificate template' });
  }
});

// PUT /api/certificates/template (Update active template & signatures - Admin)
router.put('/template', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const updates = req.body;
    let template = db.findOne('certificateTemplates', { isDefault: true }) || (db.find('certificateTemplates') || [])[0];

    if (template) {
      template = db.update('certificateTemplates', template.id, {
        ...updates,
        isDefault: true,
        updatedAt: new Date().toISOString()
      });
    } else {
      template = db.insert('certificateTemplates', {
        ...updates,
        isDefault: true,
        createdAt: new Date().toISOString()
      });
    }

    return res.json({
      success: true,
      message: 'Certificate template & e-signature settings successfully updated',
      template
    });
  } catch (error) {
    console.error('[Template Update Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update certificate template' });
  }
});

// POST /api/certificates/template/preview-pdf (Generate preview PDF on-the-fly)
router.post('/template/preview-pdf', async (req, res) => {
  try {
    const custom = req.body || {};
    const active = getActiveTemplate();
    const config = { ...active, ...custom };

    const { pdfBuffer } = await pdfService.generateCertificatePDF({
      certificateNumber: 'CERT-PREVIEW-2026',
      studentName: custom.sampleStudent || 'Alexander Vance',
      degree: custom.sampleDegree || 'Bachelor of Science in Computer Science',
      major: custom.sampleMajor || 'Software Systems & Distributed Computing',
      graduationDate: new Date().toISOString().split('T')[0],
      cgpa: '3.95',
      institution: config.institutionName,
      institutionSubtitle: config.institutionSubtitle,
      certificateTitle: config.certificateTitle,
      certifyText: config.certifyText,
      completionText: config.completionText,
      conferredText: config.conferredText,
      issuer: config.issuerDivision,
      signatory1Name: config.signatory1Name,
      signatory1Title: config.signatory1Title,
      signatory1Signature: config.signatory1Signature,
      signatory2Name: config.signatory2Name,
      signatory2Title: config.signatory2Title,
      signatory2Signature: config.signatory2Signature,
      showSignatures: config.showSignatures !== false
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="CertiFlow_Template_Preview.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('[Template Preview Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to generate preview PDF' });
  }
});

// GET /api/certificates (Student wallet or Admin list)
router.get('/', requireAuth, (req, res) => {
  try {
    let list = [];
    if (req.user.role === 'admin') {
      list = db.find('certificates');
    } else {
      const profile = db.findOne('studentProfiles', { userId: req.user.id });
      if (profile) {
        list = db.find('certificates', { studentId: profile.id });
      } else {
        list = db.find('certificates', { studentEmail: req.user.email });
      }
    }

    list.sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
    return res.json({ success: true, count: list.length, certificates: list });
  } catch (error) {
    console.error('[Certificates List Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve certificates' });
  }
});

// GET /api/certificates/:id
router.get('/:id', requireAuth, (req, res) => {
  try {
    const cert = db.findById('certificates', req.params.id) || db.findOne('certificates', { certificateNumber: req.params.id });
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }
    return res.json({ success: true, certificate: cert });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch certificate' });
  }
});

// GET /api/certificates/:id/pdf (Generate & download official PDF)
router.get('/:id/pdf', async (req, res) => {
  try {
    const cert = db.findById('certificates', req.params.id) || db.findOne('certificates', { certificateNumber: req.params.id });
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    const template = getActiveTemplate();

    const { pdfBuffer } = await pdfService.generateCertificatePDF({
      certificateNumber: cert.certificateNumber,
      studentName: cert.studentName,
      degree: cert.degree,
      major: cert.major,
      graduationDate: cert.graduationDate,
      cgpa: cert.cgpa,
      institution: template.institutionName,
      institutionSubtitle: template.institutionSubtitle,
      certificateTitle: template.certificateTitle,
      certifyText: template.certifyText,
      completionText: template.completionText,
      conferredText: template.conferredText,
      issuer: template.issuerDivision,
      signatory1Name: template.signatory1Name,
      signatory1Title: template.signatory1Title,
      signatory1Signature: template.signatory1Signature,
      signatory2Name: template.signatory2Name,
      signatory2Title: template.signatory2Title,
      signatory2Signature: template.signatory2Signature,
      showSignatures: template.showSignatures !== false
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="CertiFlow_${cert.certificateNumber}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error('[PDF Download Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to generate certificate PDF' });
  }
});

// POST /api/certificates (Admin single issue)
router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { studentId, degree, major, graduationDate, cgpa, institution } = req.body;

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'Student ID is required' });
    }

    const studentProfile = db.findById('studentProfiles', studentId) || db.findOne('studentProfiles', { studentIdNumber: studentId });
    if (!studentProfile) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const { certRecord, block } = await issueCertificateCore({
      studentProfile,
      degree,
      major,
      graduationDate,
      cgpa,
      institution
    });

    return res.status(201).json({
      success: true,
      message: 'Certificate successfully generated, hashed, and recorded on the blockchain ledger',
      certificate: certRecord,
      block
    });
  } catch (error) {
    console.error('[Single Issuance Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to issue certificate' });
  }
});

// POST /api/certificates/batch (Admin CSV Batch Issuance)
router.post('/batch', requireAuth, requireRole('admin'), upload.single('file'), async (req, res) => {
  try {
    let records = [];

    // Parse either uploaded CSV or JSON body array
    if (req.file) {
      const csvText = req.file.buffer.toString('utf8');
      const lines = csvText.split(/\r?\n/).filter(line => line.trim().length > 0);
      if (lines.length <= 1) {
        return res.status(400).json({ success: false, message: 'CSV file is empty or missing data rows' });
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values.length >= 2) {
          const row = {};
          headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
          records.push(row);
        }
      }
    } else if (req.body.records && Array.isArray(req.body.records)) {
      records = req.body.records;
    } else {
      return res.status(400).json({ success: false, message: 'Please upload a CSV file or provide an array of records' });
    }

    const issuedCertificates = [];
    const errors = [];

    for (const record of records) {
      try {
        const studentName = record.studentname || record.name || record.fullname || 'Student Candidate';
        const email = record.email || record.studentemail || `${studentName.toLowerCase().replace(/\s+/g, '.')}@university.edu`;
        const studentIdNumber = record.studentidnumber || record.studentid || `STU-${Math.floor(1000 + Math.random() * 9000)}`;
        const degree = record.degree || record.degreeprogram || 'Bachelor of Science in Computer Science';
        const major = record.major || record.department || 'Computer Science';
        const cgpa = parseFloat(record.cgpa || record.gpa || '3.75');
        const graduationDate = record.graduationdate || record.date || new Date().toISOString().split('T')[0];

        // Find or create student profile
        let profile = db.findOne('studentProfiles', { email: email.toLowerCase() });
        if (!profile) {
          profile = db.insert('studentProfiles', {
            userId: null,
            studentIdNumber,
            fullName: studentName,
            email: email.toLowerCase(),
            department: major,
            degreeProgram: degree,
            currentSemester: 8,
            gpa: cgpa,
            academicStatus: 'GRADUATED'
          });
        }

        const { certRecord } = await issueCertificateCore({
          studentProfile: profile,
          degree,
          major,
          graduationDate,
          cgpa
        });

        issuedCertificates.push(certRecord);
      } catch (err) {
        errors.push({ record, error: err.message });
      }
    }

    return res.json({
      success: true,
      message: `Batch issuance complete: ${issuedCertificates.length} certificates minted to blockchain ledger`,
      count: issuedCertificates.length,
      certificates: issuedCertificates,
      errors
    });
  } catch (error) {
    console.error('[Batch Issuance Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to process batch issuance' });
  }
});

// POST /api/certificates/:id/revoke (Admin Revocation Protocol)
router.post('/:id/revoke', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Administrative cancellation / Issued in error' } = req.body;

    const cert = db.findById('certificates', id);
    if (!cert) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    const revokedCert = blockchainService.revokeCertificate(id, reason);

    // Notify all profiles in real-time
    wsService.notifyAll({
      title: 'Certificate Revocation Notice',
      message: `Certificate #${cert.certificateNumber} (${cert.studentName}) has been REVOKED on the blockchain. Reason: ${reason}`,
      type: 'CERTIFICATE_REVOKED',
      userId: cert.userId || null,
      payload: { certId: id, certificateNumber: cert.certificateNumber, reason }
    });

    // Broadcast on-chain event
    wsService.broadcast('BLOCKCHAIN_REVOCATION', {
      certificateNumber: cert.certificateNumber,
      revokedAt: revokedCert.revokedAt,
      reason
    });

    return res.json({
      success: true,
      message: `Certificate #${cert.certificateNumber} has been successfully revoked on the blockchain ledger.`,
      certificate: revokedCert
    });
  } catch (error) {
    console.error('[Revocation Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to execute revocation protocol' });
  }
});

module.exports = router;

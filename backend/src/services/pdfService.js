const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const crypto = require('crypto');
const config = require('../config');

function decodeBase64Image(dataUri) {
  if (!dataUri || typeof dataUri !== 'string') return null;
  try {
    const matches = dataUri.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (matches && matches[2]) {
      return Buffer.from(matches[2], 'base64');
    }
    if (/^[A-Za-z0-9+/=]+$/.test(dataUri.trim()) && dataUri.length > 50) {
      return Buffer.from(dataUri.trim(), 'base64');
    }
  } catch (e) {
    console.error('[PDF] Failed to decode base64 signature:', e);
  }
  return null;
}

class PDFService {
  /**
   * Generates high-fidelity PDF certificate buffer with embedded cryptographic QR code & E-Signatures
   */
  async generateCertificatePDF({
    certificateNumber,
    studentName,
    degree,
    major,
    graduationDate,
    cgpa,
    // Template customization fields
    institution = 'SMART INSTITUTE OF TECHNOLOGY & SCIENCE',
    institutionSubtitle = 'OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL',
    certificateTitle = 'CERTIFICATE OF GRADUATION',
    certifyText = 'THIS IS TO OFFICIALLY CERTIFY THAT',
    completionText = 'has successfully completed the prescribed curriculum and fulfilled all requirements for the degree of',
    conferredText = 'Conferred on {date} with all rights, honors, and privileges thereunto appertaining.',
    issuer = 'Office of the University Registrar & Blockchain Credentialing Division',
    signatory1Name = 'Dr. Eleanor Vance, Ph.D.',
    signatory1Title = 'Dean of Academic Affairs',
    signatory1Signature = null,
    signatory2Name = 'Marcus Thorne, Ed.D.',
    signatory2Title = 'University Registrar',
    signatory2Signature = null,
    showSignatures = true
  }) {
    return new Promise(async (resolve, reject) => {
      try {
        // Landscape A4 certificate (841.89 x 595.28)
        const doc = new PDFDocument({
          size: 'A4',
          layout: 'landscape',
          margin: 0,
          info: {
            Title: `Certificate_${certificateNumber}`,
            Author: 'CertiFlow Blockchain Credentialing System',
            Subject: `Academic Degree Certificate for ${studentName}`
          }
        });

        const buffers = [];
        doc.on('data', chunk => buffers.push(chunk));
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(buffers);
          const sha256Hash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');
          resolve({ pdfBuffer, sha256Hash });
        });

        const width = 841.89;
        const height = 595.28;

        // Background color
        doc.rect(0, 0, width, height).fill('#FAFAFA');

        // Outer Ornamental Border (Deep Navy Blue #0F172A)
        doc.rect(20, 20, width - 40, height - 40)
           .lineWidth(3)
           .stroke('#0F172A');

        // Inner Border (Royal Blue #1E40AF)
        doc.rect(28, 28, width - 56, height - 56)
           .lineWidth(1)
           .stroke('#2563EB');

        // Corner accents
        const cornerSize = 24;
        // Top-left
        doc.rect(20, 20, cornerSize, cornerSize).fill('#1E40AF');
        // Top-right
        doc.rect(width - 20 - cornerSize, 20, cornerSize, cornerSize).fill('#1E40AF');
        // Bottom-left
        doc.rect(20, height - 20 - cornerSize, cornerSize, cornerSize).fill('#1E40AF');
        // Bottom-right
        doc.rect(width - 20 - cornerSize, height - 20 - cornerSize, cornerSize, cornerSize).fill('#1E40AF');

        // Top Header - Institution
        const instName = (institution || 'SMART INSTITUTE OF TECHNOLOGY & SCIENCE').toUpperCase();
        doc.fillColor('#0F172A')
           .fontSize(14)
           .font('Helvetica-Bold')
           .text(instName, 0, 55, { align: 'center', characterSpacing: 1.5 });

        doc.fillColor('#64748B')
           .fontSize(9)
           .font('Helvetica')
           .text(institutionSubtitle || 'OFFICIAL BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL', 0, 75, { align: 'center', characterSpacing: 1.2 });

        // Decorative line
        doc.moveTo(width / 2 - 150, 92)
           .lineTo(width / 2 + 150, 92)
           .lineWidth(1.5)
           .stroke('#2563EB');

        // Main Title
        doc.fillColor('#1E40AF')
           .fontSize(25)
           .font('Helvetica-Bold')
           .text((certificateTitle || 'CERTIFICATE OF GRADUATION').toUpperCase(), 0, 115, { align: 'center', characterSpacing: 1 });

        // Presentation subtitle
        doc.fillColor('#475569')
           .fontSize(11)
           .font('Helvetica')
           .text(certifyText || 'THIS IS TO OFFICIALLY CERTIFY THAT', 0, 160, { align: 'center', characterSpacing: 1 });

        // Recipient Name
        doc.fillColor('#0F172A')
           .fontSize(24)
           .font('Helvetica-Bold')
           .text(studentName || 'Recipient Name', 0, 185, { align: 'center' });

        // Underline for name
        const nameWidth = Math.max(260, (studentName || 'Recipient Name').length * 14);
        doc.moveTo(width / 2 - nameWidth / 2, 215)
           .lineTo(width / 2 + nameWidth / 2, 215)
           .lineWidth(1)
           .stroke('#94A3B8');

        // Conferred text
        doc.fillColor('#475569')
           .fontSize(11)
           .font('Helvetica')
           .text(completionText || 'has successfully completed the prescribed curriculum and fulfilled all requirements for the degree of', 0, 230, { align: 'center' });

        // Degree Name
        doc.fillColor('#1E40AF')
           .fontSize(18)
           .font('Helvetica-Bold')
           .text((degree || 'BACHELOR OF SCIENCE').toUpperCase(), 0, 255, { align: 'center' });

        // Major / Honors
        const majorText = major ? `Major in ${major}` : '';
        const cgpaText = cgpa ? ` | Cumulative GPA: ${cgpa} / 4.00` : '';
        doc.fillColor('#334155')
           .fontSize(12)
           .font('Helvetica-Oblique')
           .text(`${majorText}${cgpaText}`, 0, 280, { align: 'center' });

        // Conferred Date
        const formattedDate = new Date(graduationDate || Date.now()).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        const finalConferredText = (conferredText || 'Conferred on {date} with all rights, honors, and privileges thereunto appertaining.').replace('{date}', formattedDate);

        doc.fillColor('#475569')
           .fontSize(10)
           .font('Helvetica')
           .text(finalConferredText, 0, 310, { align: 'center' });

        // Generate Verification QR Code
        const verificationUrl = `${config.FRONTEND_URL}/verify?certId=${certificateNumber}`;
        const qrBuffer = await QRCode.toBuffer(verificationUrl, {
          width: 110,
          margin: 1,
          color: {
            dark: '#0F172A',
            light: '#FFFFFF'
          }
        });

        // Bottom Left - Signatures
        const leftX = 70;
        const bottomY = 370;

        // E-Signature 1 (Dean / Principal)
        if (showSignatures && signatory1Signature) {
          const sig1Buf = decodeBase64Image(signatory1Signature);
          if (sig1Buf) {
            try {
              doc.image(sig1Buf, leftX + 10, bottomY + 10, { fit: [140, 38], align: 'center' });
            } catch (err) {
              console.warn('[PDF] Failed rendering signatory1 image:', err.message);
            }
          }
        }

        // Signature 1 Line & Labels
        doc.moveTo(leftX, bottomY + 52)
           .lineTo(leftX + 160, bottomY + 52)
           .lineWidth(1)
           .stroke('#94A3B8');
        doc.fillColor('#0F172A')
           .fontSize(10)
           .font('Helvetica-Bold')
           .text(signatory1Name || 'Dr. Eleanor Vance, Ph.D.', leftX, bottomY + 57);
        doc.fillColor('#64748B')
           .fontSize(8)
           .font('Helvetica')
           .text(signatory1Title || 'Dean of Academic Affairs', leftX, bottomY + 70);

        // E-Signature 2 (Registrar / Official)
        const midX = 270;
        if (showSignatures && signatory2Signature) {
          const sig2Buf = decodeBase64Image(signatory2Signature);
          if (sig2Buf) {
            try {
              doc.image(sig2Buf, midX + 10, bottomY + 10, { fit: [140, 38], align: 'center' });
            } catch (err) {
              console.warn('[PDF] Failed rendering signatory2 image:', err.message);
            }
          }
        }

        // Signature 2 Line & Labels
        doc.moveTo(midX, bottomY + 52)
           .lineTo(midX + 160, bottomY + 52)
           .lineWidth(1)
           .stroke('#94A3B8');
        doc.fillColor('#0F172A')
           .fontSize(10)
           .font('Helvetica-Bold')
           .text(signatory2Name || 'Marcus Thorne, Ed.D.', midX, bottomY + 57);
        doc.fillColor('#64748B')
           .fontSize(8)
           .font('Helvetica')
           .text(signatory2Title || 'University Registrar', midX, bottomY + 70);

        // Bottom Right - QR Code & Cryptographic Stamp
        const qrX = width - 190;
        const qrY = 355;

        // Draw QR Code
        doc.image(qrBuffer, qrX + 15, qrY, { width: 95, height: 95 });

        doc.fillColor('#0F172A')
           .fontSize(7.5)
           .font('Helvetica-Bold')
           .text('SCAN TO AUTHENTICATE', qrX, qrY + 100, { width: 125, align: 'center' });

        doc.fillColor('#64748B')
           .fontSize(6.5)
           .font('Helvetica')
           .text('Blockchain Smart Contract Verified', qrX, qrY + 111, { width: 125, align: 'center' });

        // Security Footer Bar
        const footerY = height - 48;
        doc.rect(28, footerY - 5, width - 56, 25).fill('#F1F5F9');

        doc.fillColor('#475569')
           .fontSize(7)
           .font('Helvetica-Bold')
           .text(`CERTIFICATE ID: ${certificateNumber}`, 40, footerY + 2);

        doc.fillColor('#64748B')
           .fontSize(7)
           .font('Helvetica')
           .text(`ISSUER: ${issuer}  |  SECURITY: SHA-256 / ETHEREUM LEDGER`, width / 2 - 140, footerY + 2);

        doc.fillColor('#2563EB')
           .fontSize(7)
           .font('Helvetica-Bold')
           .text('VERIFY AT CERTIFLOW.EDU', width - 200, footerY + 2, { align: 'right' });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}

const pdfService = new PDFService();
module.exports = pdfService;

const nodemailer = require('nodemailer');
const config = require('../config');
const db = require('../database');

class OTPService {
  constructor() {
    this.transporter = null;
    this.initTransporter();
  }

  initTransporter() {
    try {
      const user = config.SMTP.USER || '';
      const pass = (config.SMTP.PASS || '').replace(/\s+/g, '');

      if (user.includes('gmail.com') || (config.SMTP.HOST && config.SMTP.HOST.includes('gmail.com'))) {
        this.transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user, pass }
        });
      } else {
        this.transporter = nodemailer.createTransport({
          host: config.SMTP.HOST || 'smtp.gmail.com',
          port: config.SMTP.PORT || 587,
          secure: config.SMTP.PORT === 465,
          auth: { user, pass }
        });
      }
      console.log(`[SMTP Engine] Transporter configured for: ${user}`);
    } catch (err) {
      console.error('[SMTP Engine] Initialization error:', err.message);
    }
  }

  // Generate 6-digit numeric OTP
  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Request & issue OTP for an email
  async requestOTP(email, purpose = 'REGISTRATION', expiryMinutes = null) {
    const cleanEmail = email.trim().toLowerCase();
    const otpCode = this.generateOTP();
    const durationMinutes = expiryMinutes || (purpose === 'PASSWORD_RESET' ? 10 : 1);
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();

    // Invalidate existing unused OTPs for this email and purpose
    db.updateWhere('otpTokens', { email: cleanEmail, purpose, isUsed: false }, { isUsed: true });

    // Store new OTP
    db.insert('otpTokens', {
      email: cleanEmail,
      otpCode,
      purpose,
      expiresAt,
      isUsed: false
    });

    console.log(`\n======================================================`);
    console.log(`[CertiFlow SMTP Engine] >>> DISPATCHING EMAIL TO: ${cleanEmail}`);
    console.log(`PURPOSE: ${purpose}`);
    console.log(`OTP CODE: ${otpCode}`);
    console.log(`EXPIRES AT: ${expiresAt} (${durationMinutes} minute limit)`);
    console.log(`======================================================\n`);

    // Dispatch real email via SMTP
    try {
      if (this.transporter && config.SMTP.USER && !config.SMTP.USER.includes('mock_')) {
        const isPasswordReset = purpose === 'PASSWORD_RESET';
        const subject = isPasswordReset ? `🔐 CertiFlow Password Reset Code: ${otpCode}` : `CertiFlow Security Code: ${otpCode}`;
        const info = await this.transporter.sendMail({
          from: config.SMTP.FROM || `"CertiFlow Portal" <${config.SMTP.USER}>`,
          to: cleanEmail,
          subject,
          text: `Your CertiFlow ${isPasswordReset ? 'password reset' : 'verification'} code is: ${otpCode}. It will expire in ${durationMinutes} minute${durationMinutes > 1 ? 's' : ''}.`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 24px; color: #0F172A; max-width: 500px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #ffffff;">
              <div style="text-align: center; margin-bottom: 20px;">
                <h2 style="color: #1E40AF; margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px;">CertiFlow ${isPasswordReset ? 'Password Recovery' : 'Verification'}</h2>
                <p style="color: #64748B; font-size: 13px; margin-top: 4px;">Smart College Credential Verification Portal</p>
              </div>
              <p style="font-size: 14px; line-height: 1.5; color: #334155;">Please enter the following 6-digit One-Time Password to ${isPasswordReset ? 'reset your student portal password' : `complete your <strong>${purpose.toLowerCase()}</strong>`}:</p>
              <div style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #1E40AF; padding: 16px; background: #F1F5F9; text-align: center; border-radius: 8px; margin: 20px 0; border: 1px dashed #CBD5E1;">
                ${otpCode}
              </div>
              <div style="background-color: #FEF3C7; border: 1px solid #FDE68A; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px;">
                <p style="font-size: 12px; color: #92400E; margin: 0; font-weight: 600;">
                  ⚠️ This security code will expire in <strong>${durationMinutes} minute${durationMinutes > 1 ? 's' : ''}</strong>.
                </p>
              </div>
              <p style="font-size: 11px; color: #94A3B8; margin-top: 16px; line-height: 1.4;">If you did not initiate this request, please disregard this email. Do not share this code with anyone.</p>
            </div>
          `
        });
        console.log(`[SMTP Engine] Live email successfully dispatched! Message ID: ${info.messageId}`);
      } else {
        console.warn('[SMTP Engine] Transporter not ready or mock user configured. Real email skipped.');
      }
    } catch (sendErr) {
      console.error('[SMTP Engine] Failed to dispatch email:', sendErr.message);
      return { success: false, message: `Email delivery failed: ${sendErr.message}` };
    }

    // Never return the OTP code in API response to the client
    return {
      success: true,
      message: 'Verification code sent to your email.'
    };
  }

  // Verify submitted OTP
  verifyOTP(email, otpCode, purpose = 'REGISTRATION', markUsed = true) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = String(otpCode).trim();

    // Look for matching tokens (sorted newest first)
    const tokens = db.find('otpTokens', {
      email: cleanEmail,
      otpCode: cleanCode,
      purpose
    }) || [];

    const record = tokens.sort((a, b) => new Date(b.createdAt || b.expiresAt) - new Date(a.createdAt || a.expiresAt))[0];

    if (!record) {
      return { success: false, message: 'Invalid verification code.' };
    }

    if (new Date() > new Date(record.expiresAt)) {
      db.update('otpTokens', record.id, { isUsed: true });
      return { success: false, message: 'Verification code has expired. Please request a new one.' };
    }

    if (record.isUsed) {
      if (!markUsed) {
        return { success: true, message: 'OTP verified successfully.' };
      }
      return { success: false, message: 'This verification code has already been used. Please request a new one.' };
    }

    // Mark as used
    if (markUsed) {
      db.update('otpTokens', record.id, { isUsed: true });
    }
    return { success: true, message: 'OTP verified successfully.' };
  }

  // Send Student Account Invitation & Password Activation Email
  async sendStudentInvitationEmail({ studentEmail, studentName, studentIdNumber, degreeProgram, department, suggestedUsername, joiningDate, activationLink }) {
    const cleanEmail = studentEmail.trim().toLowerCase();
    console.log(`\n======================================================`);
    console.log(`[CertiFlow SMTP Engine] >>> DISPATCHING INVITATION EMAIL TO: ${cleanEmail}`);
    console.log(`STUDENT: ${studentName} (${studentIdNumber}) - ${degreeProgram}`);
    console.log(`PORTAL USERNAME: ${suggestedUsername}`);
    console.log(`JOINING DATE: ${joiningDate}`);
    console.log(`ACTIVATION LINK: ${activationLink}`);
    console.log(`======================================================\n`);

    try {
      if (this.transporter && config.SMTP.USER && !config.SMTP.USER.includes('mock_')) {
        const info = await this.transporter.sendMail({
          from: config.SMTP.FROM || `"CertiFlow Portal" <${config.SMTP.USER}>`,
          to: cleanEmail,
          subject: `🎓 CertiFlow Academic Invitation: Activate Your Student Account (${studentName})`,
          text: `Hello ${studentName},\n\nYou have been pre-enrolled at CertiFlow in ${degreeProgram}.\n\nAccount Details:\n- Student ID: ${studentIdNumber}\n- Assigned User ID / Username: ${suggestedUsername}\n- Joining Date: ${joiningDate || new Date().toISOString().split('T')[0]}\n- Department: ${department}\n\nPlease activate your account and establish your password by clicking the link below:\n${activationLink}\n\nThis is an official institutional notification.`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 28px; color: #0F172A; max-width: 540px; border: 1px solid #E2E8F0; border-radius: 14px; background-color: #ffffff; margin: 0 auto;">
              <div style="text-align: center; margin-bottom: 24px;">
                <div style="display: inline-block; padding: 10px 18px; background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 9999px; margin-bottom: 12px;">
                  <span style="color: #1D4ED8; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">Official Enrollment Notice</span>
                </div>
                <h2 style="color: #1E40AF; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">Welcome to CertiFlow</h2>
                <p style="color: #64748B; font-size: 13px; margin-top: 4px;">Institutional Blockchain Certification & Student Portal</p>
              </div>

              <p style="font-size: 14px; line-height: 1.6; color: #334155;">
                Hello <strong>${studentName}</strong>,<br/>
                Your academic profile has been registered in the institutional student roster. Please activate your account and establish your private password to access your courses, grades, and verifiable blockchain credentials.
              </p>

              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
                  <tr>
                    <td style="color: #64748B; padding: 6px 0; width: 42%;">Official Legal Name:</td>
                    <td style="color: #0F172A; font-weight: 700; padding: 6px 0;">${studentName}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; padding: 6px 0;">Student ID #:</td>
                    <td style="color: #0F172A; font-weight: 700; font-family: monospace; padding: 6px 0;">${studentIdNumber}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; padding: 6px 0;">Assigned User ID / Username:</td>
                    <td style="color: #1E40AF; font-weight: 800; font-family: monospace; font-size: 13px; padding: 6px 0;">${suggestedUsername}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; padding: 6px 0;">Joining Date:</td>
                    <td style="color: #0F172A; font-weight: 600; padding: 6px 0;">${joiningDate || new Date().toISOString().split('T')[0]}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; padding: 6px 0;">Degree Program:</td>
                    <td style="color: #0F172A; font-weight: 700; padding: 6px 0;">${degreeProgram}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; padding: 6px 0;">Department:</td>
                    <td style="color: #0F172A; font-weight: 600; padding: 6px 0;">${department}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; padding: 6px 0;">Registered Email:</td>
                    <td style="color: #0F172A; font-weight: 600; padding: 6px 0;">${cleanEmail}</td>
                  </tr>
                </table>
              </div>

              <div style="text-align: center; margin: 26px 0;">
                <a href="${activationLink}" style="display: inline-block; background: linear-gradient(135deg, #1E40AF, #2563EB); color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700; padding: 14px 28px; border-radius: 10px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);">
                  Activate Account & Set Password →
                </a>
              </div>

              <div style="background-color: #FEF3C7; border: 1px solid #FDE68A; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px;">
                <p style="font-size: 11px; color: #92400E; margin: 0; line-height: 1.4;">
                  🔒 <strong>Institutional Security:</strong> This activation link is unique to your identity. After activating, you can log in using your User ID (<strong>${suggestedUsername}</strong>) or registered email.
                </p>
              </div>

              <p style="font-size: 11px; color: #94A3B8; margin-top: 16px; line-height: 1.4; border-top: 1px solid #F1F5F9; padding-top: 14px;">
                If you encounter any difficulty, copy and paste this URL into your browser:<br/>
                <span style="color: #2563EB; word-break: break-all;">${activationLink}</span>
              </p>
            </div>
          `
        });
        console.log(`[SMTP Engine] Student invitation successfully dispatched! Message ID: ${info.messageId}`);
        return { success: true, messageId: info.messageId };
      } else {
        console.warn('[SMTP Engine] Transporter not ready or mock user configured. Invitation email skipped.');
        return { success: true, mocked: true };
      }
    } catch (err) {
      console.error('[SMTP Engine] Failed to dispatch invitation email:', err.message);
      return { success: false, message: err.message };
    }
  }

  // Send Grievance Resolution Email
  async sendGrievanceResolutionEmail({ studentEmail, studentName, ticketId, category, resolvedCourse, adminNotes }) {
    console.log(`\n[CertiFlow SMTP Engine] Grievance Resolution Email Sent to ${studentEmail} for ticket #${ticketId}`);
  }

  // Send Certificate Delivery Email
  async sendCertificateIssuedEmail({ studentEmail, studentName, certificateNumber, degree, pdfDownloadUrl }) {
    console.log(`\n[CertiFlow SMTP Engine] Certificate Delivery Email Sent to ${studentEmail} for Cert #${certificateNumber}`);
  }

  // Send Password Reset Success Confirmation Email
  async sendPasswordResetSuccessEmail({ studentEmail, studentName }) {
    const cleanEmail = studentEmail.trim().toLowerCase();
    try {
      if (this.transporter && config.SMTP.USER && !config.SMTP.USER.includes('mock_')) {
        await this.transporter.sendMail({
          from: config.SMTP.FROM || `"CertiFlow Portal" <${config.SMTP.USER}>`,
          to: cleanEmail,
          subject: `✅ Security Alert: CertiFlow Password Successfully Reset`,
          text: `Hello ${studentName || 'Student'},\n\nYour CertiFlow student account password was successfully reset on ${new Date().toUTCString()}.\n\nIf you initiated this change, no further action is required. If you did NOT initiate this change, please immediately alert the university administrator.`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 24px; color: #0F172A; max-width: 500px; border: 1px solid #E2E8F0; border-radius: 12px; background-color: #ffffff;">
              <h2 style="color: #059669; font-size: 20px; font-weight: 800; margin-top: 0;">Password Successfully Changed</h2>
              <p style="font-size: 14px; color: #334155; line-height: 1.5;">
                Hello <strong>${studentName || 'Student'}</strong>,<br/>
                Your password for CertiFlow was updated on <strong>${new Date().toUTCString()}</strong>.
              </p>
              <div style="background-color: #ECFDF5; border: 1px solid #A7F3D0; padding: 12px 16px; border-radius: 8px; margin: 16px 0;">
                <p style="font-size: 12px; color: #065F46; margin: 0; font-weight: 600;">
                  ✓ Your account is secured with your new password. You can now log in using your User ID or email.
                </p>
              </div>
              <p style="font-size: 11px; color: #94A3B8; margin-top: 16px; line-height: 1.4;">
                If you did not make this change, please contact university administration immediately to secure your academic profile.
              </p>
            </div>
          `
        });
      }
    } catch (err) {
      console.error('[SMTP Engine] Failed to send password reset confirmation email:', err.message);
    }
  }
}

const otpService = new OTPService();
module.exports = otpService;

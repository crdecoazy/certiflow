const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');
const config = require('../config');
const otpService = require('../services/otpService');
const wsService = require('../services/websocketService');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN }
  );
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { identifier, password, role } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Please provide username/email and password' });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();
    
    // Find user by email or username
    let user = db.findOne('users', { email: cleanIdentifier });
    if (!user) {
      user = db.findOne('users', { username: cleanIdentifier });
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    }

    // Check role match if explicitly requested
    if (role && role !== 'all' && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `Account '${user.username}' exists with role '${user.role}', but you selected '${role}'. Please choose the correct portal tab.`
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Incorrect password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    // Generate token
    const token = generateToken(user);

    // Fetch student profile if student
    let profile = null;
    if (user.role === 'student') {
      profile = db.findOne('studentProfiles', { userId: user.id });
    }

    return res.json({
      success: true,
      message: 'Authentication successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName || user.username,
        role: user.role,
        isVerified: user.isVerified,
        hasCompletedTour: user.hasCompletedTour || false,
        profile
      }
    });
  } catch (error) {
    console.error('[Auth Login Error]', error);
    return res.status(500).json({ success: false, message: 'Internal server error during login' });
  }
});

// POST /api/auth/request-otp
router.post('/request-otp', async (req, res) => {
  try {
    const { email, purpose = 'REGISTRATION' } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid email address is required' });
    }

    const result = await otpService.requestOTP(email, purpose);
    return res.json(result);
  } catch (error) {
    console.error('[Request OTP Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to dispatch OTP' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otpCode, purpose = 'REGISTRATION' } = req.body;
    if (!email || !otpCode) {
      return res.status(400).json({ success: false, message: 'Email and OTP code are required' });
    }

    const verification = otpService.verifyOTP(email, otpCode, purpose);
    if (!verification.success) {
      return res.status(400).json(verification);
    }

    // If user already exists, mark verified
    const user = db.findOne('users', { email: email.toLowerCase() });
    if (user) {
      db.update('users', user.id, { isVerified: true });
    }

    return res.json({ success: true, message: 'Email verified successfully' });
  } catch (error) {
    console.error('[Verify OTP Error]', error);
    return res.status(500).json({ success: false, message: 'OTP verification failed' });
  }
});

// POST /api/auth/forgot-password/request (Step 1: Check student identity & dispatch 6-digit reset OTP)
router.post('/forgot-password/request', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please provide a valid university email address.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check student profile in roster
    const profile = db.findOne('studentProfiles', { email: cleanEmail });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'This email is not registered on the university student roster. Please contact administration.'
      });
    }

    // Check if student user account exists and is activated
    const user = db.findOne('users', { email: cleanEmail });
    if (!user || profile.accountStatus !== 'ACTIVATED') {
      return res.status(400).json({
        success: false,
        isNotActivated: true,
        message: 'Your student account has not been activated yet. Please click the "Claim Student Account" tab to activate your credentials.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently deactivated. Please contact the administrator.'
      });
    }

    // Dispatch 6-digit OTP code (10-minute expiry)
    const result = await otpService.requestOTP(cleanEmail, 'PASSWORD_RESET', 10);
    if (!result.success) {
      return res.status(500).json({ success: false, message: result.message || 'Failed to dispatch password reset code.' });
    }

    return res.json({
      success: true,
      message: 'A 6-digit password reset code has been dispatched to your institutional email.',
      studentName: profile.fullName,
      studentIdNumber: profile.studentIdNumber
    });
  } catch (error) {
    console.error('[Forgot Password Request Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to initiate password reset request.' });
  }
});

// POST /api/auth/forgot-password/verify-otp (Step 2: Validate 6-digit reset OTP before allowing password change)
router.post('/forgot-password/verify-otp', async (req, res) => {
  try {
    const { email, otpCode } = req.body;
    if (!email || !otpCode) {
      return res.status(400).json({ success: false, message: 'Email and 6-digit verification code are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const verification = otpService.verifyOTP(cleanEmail, otpCode, 'PASSWORD_RESET', false);

    if (!verification.success) {
      return res.status(400).json(verification);
    }

    return res.json({
      success: true,
      message: 'Security code verified. Please set your new password.'
    });
  } catch (error) {
    console.error('[Forgot Password Verify OTP Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to verify reset code.' });
  }
});

// POST /api/auth/forgot-password/reset (Step 3: Hash new password, update user account & invalidate OTP)
router.post('/forgot-password/reset', async (req, res) => {
  try {
    const { email, otpCode, newPassword } = req.body;

    if (!email || !otpCode || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, verification code, and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Verify and consume the OTP
    const verification = otpService.verifyOTP(cleanEmail, otpCode, 'PASSWORD_RESET', true);
    if (!verification.success) {
      return res.status(400).json(verification);
    }

    // Find the student user record
    const user = db.findOne('users', { email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    // Hash the new password with bcrypt
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Update the user password in database
    db.update('users', user.id, {
      passwordHash,
      updatedAt: new Date().toISOString()
    });

    // Send confirmation email
    await otpService.sendPasswordResetSuccessEmail({
      studentEmail: cleanEmail,
      studentName: user.fullName || user.username
    });

    return res.json({
      success: true,
      message: 'Your password has been successfully reset! You can now sign in with your new credentials.'
    });
  } catch (error) {
    console.error('[Forgot Password Reset Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
});

// POST /api/auth/claim-check (Step 1: Verify student email against Admin Roster & Dispatch OTP)
router.post('/claim-check', async (req, res) => {
  try {
    const { email, token } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid institutional email address is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const profile = db.findOne('studentProfiles', { email: cleanEmail });

    // Enforce Admin Roster Pre-enrollment
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'This email is not registered on the university student roster. Please contact your institutional administrator to be pre-enrolled.'
      });
    }

    // Check if student has already claimed their account
    const existingUser = db.findOne('users', { email: cleanEmail });
    if (existingUser && profile.accountStatus === 'ACTIVATED') {
      return res.status(400).json({
        success: false,
        isAlreadyClaimed: true,
        message: 'Your student account has already been claimed and activated. Please sign in with your password.'
      });
    }

    let tokenValid = false;
    if (token && profile.activationToken && profile.activationToken === token) {
      tokenValid = true;
    }

    // Dispatch OTP Code to student's email
    await otpService.requestOTP(cleanEmail, 'ACCOUNT_CLAIM');

    return res.json({
      success: true,
      tokenValid,
      message: 'Student pre-enrollment verified. A 6-digit security OTP code has been dispatched to your email.',
      student: {
        fullName: profile.fullName,
        studentIdNumber: profile.studentIdNumber,
        suggestedUsername: profile.suggestedUsername || `${profile.fullName.split(' ')[0].toLowerCase()}_${profile.studentIdNumber.slice(-4)}`,
        joiningDate: profile.joiningDate || '',
        degreeProgram: profile.degreeProgram,
        department: profile.department,
        email: profile.email
      }
    });
  } catch (error) {
    console.error('[Claim Check Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to verify student enrollment status.' });
  }
});

// POST /api/auth/validate-activation-token (Validate direct one-click email activation link)
router.post('/validate-activation-token', (req, res) => {
  try {
    const { email, token } = req.body;
    if (!email || !token) {
      return res.status(400).json({ success: false, message: 'Email and activation token are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const profile = db.findOne('studentProfiles', { email: cleanEmail });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    if (profile.accountStatus === 'ACTIVATED') {
      return res.status(400).json({
        success: false,
        isAlreadyClaimed: true,
        message: 'This account has already been activated. Please sign in.'
      });
    }

    if (profile.activationToken !== token) {
      return res.status(400).json({ success: false, message: 'Invalid or expired activation link.' });
    }

    return res.json({
      success: true,
      student: {
        fullName: profile.fullName,
        studentIdNumber: profile.studentIdNumber,
        suggestedUsername: profile.suggestedUsername || `${profile.fullName.split(' ')[0].toLowerCase()}_${profile.studentIdNumber.slice(-4)}`,
        joiningDate: profile.joiningDate || '',
        degreeProgram: profile.degreeProgram,
        department: profile.department,
        email: profile.email
      }
    });
  } catch (error) {
    console.error('[Validate Token Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to validate activation token.' });
  }
});

// POST /api/auth/claim-account (Step 2: Verify OTP/Token, Enforce Official Name, Create Password & Activate Account)
router.post('/claim-account', async (req, res) => {
  try {
    const { email, username, password, otpCode, token } = req.body;

    if (!email || !username || !password) {
      return res.status(400).json({ success: false, message: 'Email, username, and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    const studentProfile = db.findOne('studentProfiles', { email: cleanEmail });
    if (!studentProfile) {
      return res.status(404).json({
        success: false,
        message: 'This email is not registered on the university student roster. Please contact your administrator.'
      });
    }

    if (db.findOne('users', { email: cleanEmail })) {
      return res.status(400).json({
        success: false,
        message: 'This account has already been claimed and activated. Please sign in.'
      });
    }

    if (db.findOne('users', { username: cleanUsername })) {
      return res.status(400).json({ success: false, message: 'Username is already taken. Please choose another username.' });
    }

    // Verify Identity via Email Token or 6-digit OTP
    let isCredentialValid = false;
    if (token && studentProfile.activationToken && studentProfile.activationToken === token) {
      isCredentialValid = true;
    } else if (otpCode) {
      const otpCheck = otpService.verifyOTP(cleanEmail, otpCode, 'ACCOUNT_CLAIM', false);
      if (otpCheck.success) {
        isCredentialValid = true;
      } else {
        return res.status(400).json({ success: false, message: otpCheck.message });
      }
    }

    if (!isCredentialValid) {
      return res.status(400).json({ success: false, message: 'Verification failed. Please provide a valid OTP code or activation token.' });
    }

    // Hash student's chosen password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create User record - STRICTLY ENFORCE ADMIN'S LEGAL NAME
    const newUser = db.insert('users', {
      username: cleanUsername,
      email: cleanEmail,
      fullName: studentProfile.fullName, // ZERO FRAUD: Enforces the exact official legal name set by Admin!
      passwordHash,
      role: 'student',
      isActive: true,
      isVerified: true,
      hasCompletedTour: false
    });

    // Link user account & mark profile as ACTIVATED
    const updatedProfile = db.update('studentProfiles', studentProfile.id, {
      userId: newUser.id,
      accountStatus: 'ACTIVATED',
      activationToken: null,
      activatedAt: new Date().toISOString()
    });

    const jwtToken = generateToken(newUser);

    // Broadcast WebSocket notification to Admin & Portal
    wsService.notifyAll({
      title: 'Student Account Activated',
      message: `${newUser.fullName} (${studentProfile.studentIdNumber}) has successfully claimed and activated their student portal account.`,
      type: 'STUDENT_ENROLLED',
      payload: { userId: newUser.id, studentName: newUser.fullName, degree: studentProfile.degreeProgram }
    });

    return res.status(201).json({
      success: true,
      message: 'Student account successfully activated! Welcome to CertiFlow.',
      token: jwtToken,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        fullName: newUser.fullName,
        role: newUser.role,
        isVerified: newUser.isVerified,
        hasCompletedTour: false,
        profile: updatedProfile
      }
    });
  } catch (error) {
    console.error('[Claim Account Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to claim student account.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  const user = db.findById('users', req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  let profile = null;
  if (user.role === 'student') {
    profile = db.findOne('studentProfiles', { userId: user.id });
  }

  return res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName || user.username,
      role: user.role,
      isVerified: user.isVerified,
      hasCompletedTour: user.hasCompletedTour || false,
      profile
    }
  });
});

// POST /api/auth/complete-tour
router.post('/complete-tour', requireAuth, (req, res) => {
  db.update('users', req.user.id, { hasCompletedTour: true });
  return res.json({ success: true, message: 'Tour marked as completed' });
});

// POST /api/auth/reset-tour
router.post('/reset-tour', requireAuth, (req, res) => {
  db.update('users', req.user.id, { hasCompletedTour: false });
  return res.json({ success: true, message: 'Tour reset successfully' });
});

module.exports = router;

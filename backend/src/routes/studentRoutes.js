const express = require('express');
const db = require('../database');
const config = require('../config');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/students/profile (Current student profile)
router.get('/profile', requireAuth, (req, res) => {
  try {
    let profile = db.findOne('studentProfiles', { userId: req.user.id });
    if (!profile && req.user.email) {
      profile = db.findOne('studentProfiles', { email: req.user.email.toLowerCase().trim() });
      if (profile && !profile.userId) {
        db.update('studentProfiles', profile.id, { userId: req.user.id });
      }
    }
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const assignedCourse = db.findById('courses', profile.assignedCourseId) || {
      id: profile.assignedCourseId,
      code: profile.assignedCourseCode || 'CS-401',
      title: profile.assignedCourseTitle || 'Distributed Systems',
      credits: 4,
      instructor: 'Faculty Advisor',
      schedule: 'Mon/Wed 10:00 AM'
    };

    const allCourses = db.find('courses');

    return res.json({
      success: true,
      profile: {
        ...profile,
        assignedCourse
      },
      availableCourses: allCourses
    });
  } catch (error) {
    console.error('[Student Profile Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve profile' });
  }
});

// PUT /api/students/profile (Student update personal details: DOB, Phone, Address, Username)
router.put('/profile', requireAuth, async (req, res) => {
  try {
    let profile = db.findOne('studentProfiles', { userId: req.user.id });
    if (!profile && req.user.email) {
      profile = db.findOne('studentProfiles', { email: req.user.email.toLowerCase().trim() });
      if (profile && !profile.userId) {
        db.update('studentProfiles', profile.id, { userId: req.user.id });
      }
    }
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const { dob, phone, address, username, bio, emergencyContact } = req.body;
    const user = db.findById('users', req.user.id);

    // If username is being updated, check uniqueness
    if (username && user && username.trim().toLowerCase() !== user.username.toLowerCase()) {
      const cleanUsername = username.trim().toLowerCase();
      if (cleanUsername.length < 3) {
        return res.status(400).json({ success: false, message: 'Username must be at least 3 characters' });
      }
      const existingUser = db.findOne('users', { username: cleanUsername });
      if (existingUser && existingUser.id !== user.id) {
        return res.status(400).json({ success: false, message: 'Username is already taken by another user' });
      }
      db.update('users', user.id, { username: cleanUsername });
    }

    const profileUpdates = {
      ...(dob !== undefined && { dob }),
      ...(phone !== undefined && { phone }),
      ...(address !== undefined && { address }),
      ...(bio !== undefined && { bio }),
      ...(emergencyContact !== undefined && { emergencyContact })
    };

    const updatedProfile = db.update('studentProfiles', profile.id, profileUpdates);
    const updatedUser = db.findById('users', req.user.id);

    return res.json({
      success: true,
      message: 'Student profile details updated successfully',
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        role: updatedUser.role,
        isVerified: updatedUser.isVerified,
        hasCompletedTour: updatedUser.hasCompletedTour,
        profile: updatedProfile
      },
      profile: updatedProfile
    });
  } catch (error) {
    console.error('[Update Profile Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update student profile' });
  }
});

// GET /api/students (Admin list all students)
router.get('/', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { search, department } = req.query;
    let profiles = db.find('studentProfiles');

    if (search) {
      const q = search.toLowerCase();
      profiles = profiles.filter(p =>
        (p.fullName && p.fullName.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.studentIdNumber && p.studentIdNumber.toLowerCase().includes(q)) ||
        (p.suggestedUsername && p.suggestedUsername.toLowerCase().includes(q))
      );
    }

    if (department) {
      profiles = profiles.filter(p => p.department === department);
    }

    // Attach course details and certificate
    const enriched = profiles.map(p => {
      const course = db.findById('courses', p.assignedCourseId);
      const certificate = db.findOne('certificates', { studentId: p.id });
      const user = p.userId ? db.findById('users', p.userId) : null;
      return {
        ...p,
        currentUsername: user ? user.username : p.suggestedUsername,
        userEmail: user ? user.email : p.email,
        courseDetails: course,
        hasCertificate: !!certificate,
        certificateId: certificate ? certificate.certificateNumber : null,
        certificateDetails: certificate ? {
          certificateNumber: certificate.certificateNumber,
          blockchainTxHash: certificate.blockchainTxHash,
          issueDate: certificate.issueDate || certificate.graduationDate,
          gpa: certificate.gpa
        } : null
      };
    });

    return res.json({ success: true, count: enriched.length, students: enriched });
  } catch (error) {
    console.error('[Admin Students List Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to load students' });
  }
});

// GET /api/students/:id (Admin get full student profile details)
router.get('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const profile = db.findById('studentProfiles', id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const course = db.findById('courses', profile.assignedCourseId);
    const certificate = db.findOne('certificates', { studentId: profile.id });
    const user = profile.userId ? db.findById('users', profile.userId) : null;
    const grievances = db.find('grievances', { studentId: profile.id }) || [];

    return res.json({
      success: true,
      student: {
        ...profile,
        currentUsername: user ? user.username : profile.suggestedUsername,
        userEmail: user ? user.email : profile.email,
        userAccountActive: user ? user.isActive : false,
        courseDetails: course,
        hasCertificate: !!certificate,
        certificateId: certificate ? certificate.certificateNumber : null,
        certificateDetails: certificate,
        grievances
      }
    });
  } catch (error) {
    console.error('[Admin Get Student Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve student details' });
  }
});

const crypto = require('crypto');
const otpService = require('../services/otpService');

// POST /api/students (Admin create student)
router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { fullName, email, studentIdNumber, department, degreeProgram, currentSemester, gpa, assignedCourseId, joiningDate } = req.body;

    if (!fullName || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    if (db.findOne('studentProfiles', { email: cleanEmail })) {
      return res.status(400).json({ success: false, message: 'Student profile already exists with this email' });
    }

    const course = assignedCourseId ? db.findById('courses', assignedCourseId) : db.findOne('courses');
    const activationToken = crypto.randomBytes(24).toString('hex');
    const finalStudentId = studentIdNumber || `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const finalDegree = degreeProgram || 'Bachelor of Science in Computer Science';
    const finalDept = department || 'Computer Science & Engineering';
    const finalJoiningDate = joiningDate || new Date().toISOString().split('T')[0];

    // Auto-generate username: first_name + "_" + last_4_digits_of_student_id
    const firstName = fullName.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanDigits = finalStudentId.replace(/[^0-9]/g, '');
    const last4 = cleanDigits.length >= 4 ? cleanDigits.slice(-4) : Math.floor(1000 + Math.random() * 9000).toString();
    const autoUsername = `${firstName || 'student'}_${last4}`;

    const newProfile = db.insert('studentProfiles', {
      userId: null,
      studentIdNumber: finalStudentId,
      suggestedUsername: autoUsername,
      fullName: fullName.trim(),
      email: cleanEmail,
      joiningDate: finalJoiningDate,
      department: finalDept,
      degreeProgram: finalDegree,
      currentSemester: parseInt(currentSemester || '1', 10),
      gpa: parseFloat(gpa || '3.50'),
      assignedCourseId: course ? course.id : '',
      assignedCourseCode: course ? course.code : '',
      assignedCourseTitle: course ? course.title : '',
      section: 'Sec-A',
      academicStatus: 'ENROLLED',
      accountStatus: 'INVITED',
      dob: '',
      phone: '',
      address: '',
      activationToken,
      activationExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    });

    // Dispatch Invitation Email to student with activation link & auto-username
    const activationLink = `${config.FRONTEND_URL}/?action=claim&email=${encodeURIComponent(cleanEmail)}&token=${activationToken}`;

    otpService.sendStudentInvitationEmail({
      studentEmail: cleanEmail,
      studentName: fullName.trim(),
      studentIdNumber: finalStudentId,
      degreeProgram: finalDegree,
      department: finalDept,
      suggestedUsername: autoUsername,
      joiningDate: finalJoiningDate,
      activationLink
    }).catch(err => console.error('[Invitation Email Error]:', err));

    return res.status(201).json({
      success: true,
      message: `Student pre-enrolled! User ID "${autoUsername}" generated and invitation email dispatched.`,
      student: newProfile
    });
  } catch (error) {
    console.error('[Admin Create Student Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to add student record' });
  }
});

// POST /api/students/bulk-import (Admin bulk import students via CSV/JSON Array)
router.post('/bulk-import', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { students: rawStudents, sendInvitations = true } = req.body;

    if (!Array.isArray(rawStudents) || rawStudents.length === 0) {
      return res.status(400).json({ success: false, message: 'An array of student records is required for bulk import.' });
    }

    const allCourses = db.find('courses');
    const defaultCourse = allCourses.length > 0 ? allCourses[0] : null;

    const imported = [];
    const skipped = [];

    for (let index = 0; index < rawStudents.length; index++) {
      const row = rawStudents[index];
      const fullName = (row.fullName || row.name || row.studentName || '').trim();
      const rawEmail = (row.email || row.emailAddress || '').trim().toLowerCase();

      if (!fullName || !rawEmail) {
        skipped.push({
          row: index + 1,
          fullName: fullName || '(Empty Name)',
          email: rawEmail || '(Empty Email)',
          reason: 'Full name and email are required'
        });
        continue;
      }

      // Check if student profile already exists in DB
      const existing = db.findOne('studentProfiles', { email: rawEmail });
      if (existing) {
        skipped.push({
          row: index + 1,
          fullName,
          email: rawEmail,
          reason: 'Email is already enrolled in roster'
        });
        continue;
      }

      // Check duplicate within the current batch
      if (imported.some(item => item.email === rawEmail)) {
        skipped.push({
          row: index + 1,
          fullName,
          email: rawEmail,
          reason: 'Duplicate email within the same import batch'
        });
        continue;
      }

      // Determine course
      let assignedCourse = null;
      if (row.assignedCourseId) {
        assignedCourse = db.findById('courses', row.assignedCourseId);
      } else if (row.assignedCourseCode) {
        const cleanCode = row.assignedCourseCode.trim().toLowerCase();
        assignedCourse = allCourses.find(c => c.code.toLowerCase() === cleanCode);
      }
      if (!assignedCourse) {
        assignedCourse = defaultCourse;
      }

      const finalStudentId = (row.studentIdNumber || row.studentId || row.idNumber || '').trim() || `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const finalDegree = (row.degreeProgram || row.degree || '').trim() || 'Bachelor of Science in Computer Science';
      const finalDept = (row.department || row.dept || '').trim() || 'Computer Science & Engineering';
      const finalJoiningDate = (row.joiningDate || row.joinDate || '').trim() || new Date().toISOString().split('T')[0];
      const activationToken = crypto.randomBytes(24).toString('hex');

      // Auto-generate username: first_name + "_" + last_4_digits_of_student_id
      const firstName = fullName.split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      const cleanDigits = finalStudentId.replace(/[^0-9]/g, '');
      const last4 = cleanDigits.length >= 4 ? cleanDigits.slice(-4) : Math.floor(1000 + Math.random() * 9000).toString();
      const autoUsername = `${firstName || 'student'}_${last4}`;

      const newProfile = db.insert('studentProfiles', {
        userId: null,
        studentIdNumber: finalStudentId,
        suggestedUsername: autoUsername,
        fullName,
        email: rawEmail,
        joiningDate: finalJoiningDate,
        department: finalDept,
        degreeProgram: finalDegree,
        currentSemester: parseInt(row.currentSemester || row.semester || '1', 10),
        gpa: parseFloat(row.gpa || '3.50'),
        assignedCourseId: assignedCourse ? assignedCourse.id : '',
        assignedCourseCode: assignedCourse ? assignedCourse.code : '',
        assignedCourseTitle: assignedCourse ? assignedCourse.title : '',
        section: row.section || 'Sec-A',
        academicStatus: 'ENROLLED',
        accountStatus: 'INVITED',
        dob: row.dob || '',
        phone: row.phone || row.contact || '',
        address: row.address || '',
        activationToken,
        activationExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      });

      imported.push({
        id: newProfile.id,
        fullName: newProfile.fullName,
        email: newProfile.email,
        studentIdNumber: newProfile.studentIdNumber,
        suggestedUsername: autoUsername,
        joiningDate: finalJoiningDate,
        activationToken
      });

      // Dispatch invitation email if requested
      if (sendInvitations) {
        const activationLink = `${config.FRONTEND_URL}/?action=claim&email=${encodeURIComponent(rawEmail)}&token=${activationToken}`;
        otpService.sendStudentInvitationEmail({
          studentEmail: rawEmail,
          studentName: fullName,
          studentIdNumber: finalStudentId,
          degreeProgram: finalDegree,
          department: finalDept,
          suggestedUsername: autoUsername,
          joiningDate: finalJoiningDate,
          activationLink
        }).catch(err => console.error(`[Bulk Import Email Error for ${rawEmail}]:`, err));
      }
    }

    return res.status(201).json({
      success: true,
      message: `Bulk import completed! ${imported.length} student(s) pre-enrolled successfully${skipped.length > 0 ? `, ${skipped.length} skipped` : ''}.`,
      importedCount: imported.length,
      skippedCount: skipped.length,
      totalProcessed: rawStudents.length,
      imported,
      skipped
    });
  } catch (error) {
    console.error('[Bulk Import Students Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to process bulk import.' });
  }
});

// POST /api/students/:id/resend-invite (Admin re-send invitation email)
router.post('/:id/resend-invite', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const profile = db.findById('studentProfiles', id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    if (profile.accountStatus === 'ACTIVATED') {
      return res.status(400).json({ success: false, message: 'Student account has already been claimed and activated.' });
    }

    const activationToken = crypto.randomBytes(24).toString('hex');
    db.update('studentProfiles', profile.id, {
      activationToken,
      activationExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    });

    const activationLink = `${config.FRONTEND_URL}/?action=claim&email=${encodeURIComponent(profile.email)}&token=${activationToken}`;

    await otpService.sendStudentInvitationEmail({
      studentEmail: profile.email,
      studentName: profile.fullName,
      studentIdNumber: profile.studentIdNumber,
      degreeProgram: profile.degreeProgram,
      department: profile.department,
      suggestedUsername: profile.suggestedUsername || `${profile.fullName.split(' ')[0].toLowerCase()}_${profile.studentIdNumber.slice(-4)}`,
      joiningDate: profile.joiningDate || new Date().toISOString().split('T')[0],
      activationLink
    });

    return res.json({ success: true, message: `Activation invitation re-sent to ${profile.email}` });
  } catch (error) {
    console.error('[Resend Invite Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to resend invitation email' });
  }
});

// PUT /api/students/:id (Admin update student)
router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // If updating assigned course, sync code and title
    if (updates.assignedCourseId) {
      const course = db.findById('courses', updates.assignedCourseId);
      if (course) {
        updates.assignedCourseCode = course.code;
        updates.assignedCourseTitle = course.title;
      }
    }

    const updated = db.update('studentProfiles', id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    return res.json({ success: true, message: 'Student record updated', student: updated });
  } catch (error) {
    console.error('[Admin Update Student Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update student' });
  }
});

// DELETE /api/students/:id (Admin delete student)
router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const deleted = db.delete('studentProfiles', id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Student record not found' });
    }
    return res.json({ success: true, message: 'Student record deleted successfully' });
  } catch (error) {
    console.error('[Admin Delete Student Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to delete student' });
  }
});

module.exports = router;

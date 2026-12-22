const express = require('express');
const db = require('../database');
const wsService = require('../services/websocketService');
const otpService = require('../services/otpService');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/grievances
router.get('/', requireAuth, (req, res) => {
  try {
    const { status, category } = req.query;
    let tickets = [];

    if (req.user.role === 'admin') {
      tickets = db.find('grievanceTickets');
    } else {
      // Find student profile
      const profile = db.findOne('studentProfiles', { userId: req.user.id });
      if (profile) {
        tickets = db.find('grievanceTickets', { studentId: profile.id });
      } else {
        tickets = db.find('grievanceTickets', { studentEmail: req.user.email });
      }
    }

    if (status && status !== 'ALL') {
      tickets = tickets.filter(t => t.status === status);
    }
    if (category && category !== 'ALL') {
      tickets = tickets.filter(t => t.category === category);
    }

    // Sort newest first
    tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({ success: true, count: tickets.length, tickets });
  } catch (error) {
    console.error('[Grievances GET Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch grievance tickets' });
  }
});

// POST /api/grievances (Student raises complaint)
router.post('/', requireAuth, (req, res) => {
  try {
    const { category, title, description, requestedCourseId, requestedCourseCode } = req.body;

    if (!category || !title || !description) {
      return res.status(400).json({ success: false, message: 'Category, title, and detailed description are required' });
    }

    // Get student profile
    const profile = db.findOne('studentProfiles', { userId: req.user.id }) || {
      id: `prof_${req.user.id}`,
      fullName: req.user.fullName,
      email: req.user.email,
      studentIdNumber: 'STU-TEMP',
      assignedCourseCode: 'N/A'
    };

    const newTicket = db.insert('grievanceTickets', {
      studentId: profile.id,
      userId: req.user.id,
      studentName: profile.fullName,
      studentEmail: profile.email,
      studentIdNumber: profile.studentIdNumber,
      category,
      title,
      description,
      currentCourseCode: profile.assignedCourseCode || 'N/A',
      requestedCourseId: requestedCourseId || null,
      requestedCourseCode: requestedCourseCode || null,
      status: 'OPEN',
      adminNotes: '',
      resolvedCourseId: null,
      resolvedCourseTitle: null,
      createdAt: new Date().toISOString()
    });

    // Notify all profiles in real-time
    wsService.notifyAll({
      title: 'Student Grievance Raised',
      message: `${profile.fullName} filed complaint: "${title}"`,
      type: 'GRIEVANCE_NEW',
      userId: req.user.id,
      payload: { ticketId: newTicket.id, studentName: profile.fullName, title }
    });

    return res.status(201).json({ success: true, message: 'Grievance ticket created successfully', ticket: newTicket });
  } catch (error) {
    console.error('[Create Grievance Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to raise grievance' });
  }
});

// POST /api/grievances/:id/resolve (Admin resolves ticket and updates student database)
router.post('/:id/resolve', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { status = 'RESOLVED', adminNotes, reassignCourseId } = req.body;

    const ticket = db.findById('grievanceTickets', id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Grievance ticket not found' });
    }

    let resolvedCourse = null;
    let updates = {
      status,
      adminNotes: adminNotes || 'Ticket addressed and resolved by Academic Helpdesk.',
      updatedAt: new Date().toISOString()
    };

    // If reassignCourseId is provided, update student profile in database!
    if (reassignCourseId) {
      resolvedCourse = db.findById('courses', reassignCourseId);
      if (resolvedCourse) {
        updates.resolvedCourseId = resolvedCourse.id;
        updates.resolvedCourseCode = resolvedCourse.code;
        updates.resolvedCourseTitle = resolvedCourse.title;

        // Update student profile directly in DB
        db.update('studentProfiles', ticket.studentId, {
          assignedCourseId: resolvedCourse.id,
          assignedCourseCode: resolvedCourse.code,
          assignedCourseTitle: resolvedCourse.title,
          section: resolvedCourse.section || 'Sec-A'
        });

        console.log(`[Helpdesk Resolution] Database updated for Student ${ticket.studentName}: Course reassigned to ${resolvedCourse.code} (${resolvedCourse.title})`);
      }
    }

    const updatedTicket = db.update('grievanceTickets', id, updates);

    // Trigger real-time alert to all profiles
    wsService.notifyAll({
      title: status === 'RESOLVED' ? 'Grievance Ticket Resolved' : 'Grievance Status Updated',
      message: status === 'RESOLVED'
        ? `Grievance #${id} for ${ticket.studentName} has been resolved. Course assignment updated to ${resolvedCourse ? resolvedCourse.code : 'requested selection'}.`
        : `Grievance #${id} for ${ticket.studentName} status changed to ${status}. Note: ${adminNotes}`,
      type: 'GRIEVANCE_RESOLVED',
      userId: ticket.userId || null,
      payload: { ticketId: id, status, updatedCourse: resolvedCourse, studentName: ticket.studentName }
    });

    // Trigger simulated/real email
    await otpService.sendGrievanceResolutionEmail({
      studentEmail: ticket.studentEmail,
      studentName: ticket.studentName,
      ticketId: id,
      category: ticket.category,
      resolvedCourse: resolvedCourse ? resolvedCourse.title : 'Standard Mapping',
      adminNotes: updates.adminNotes
    });

    return res.json({
      success: true,
      message: 'Grievance ticket resolved and student record updated successfully',
      ticket: updatedTicket
    });
  } catch (error) {
    console.error('[Resolve Grievance Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to resolve grievance' });
  }
});

module.exports = router;

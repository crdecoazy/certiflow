const express = require('express');
const db = require('../database');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/courses - List courses with optional filtering by degreeProgramId
router.get('/', (req, res) => {
  try {
    const { degreeProgramId, search } = req.query;
    let courses = db.find('courses');

    if (degreeProgramId) {
      courses = courses.filter(c => c.degreeProgramId === degreeProgramId);
    }

    if (search) {
      const q = search.toLowerCase();
      courses = courses.filter(c =>
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.department && c.department.toLowerCase().includes(q)) ||
        (c.instructor && c.instructor.toLowerCase().includes(q))
      );
    }

    return res.json({ success: true, count: courses.length, courses });
  } catch (error) {
    console.error('[Courses Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to load courses' });
  }
});

// GET /api/courses/:id - Fetch single course
router.get('/:id', (req, res) => {
  try {
    const course = db.findById('courses', req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    return res.json({ success: true, course });
  } catch (error) {
    console.error('[Course Detail Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to load course' });
  }
});

// POST /api/courses - Admin create course (mapped to degree program)
router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const {
      code,
      title,
      department,
      credits,
      instructor,
      schedule,
      section,
      semester,
      degreeProgramId,
      description
    } = req.body;

    if (!code || !title) {
      return res.status(400).json({ success: false, message: 'Course code and title are required' });
    }

    let degreeProgramName = '';
    let finalDept = department;
    if (degreeProgramId) {
      const degree = db.findById('degreePrograms', degreeProgramId);
      if (degree) {
        degreeProgramName = degree.name;
        if (!finalDept) finalDept = degree.department;
      }
    }

    const course = db.insert('courses', {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      department: finalDept || 'Computer Science & Engineering',
      credits: parseInt(credits || '3', 10),
      instructor: instructor ? instructor.trim() : 'Faculty Advisor',
      schedule: schedule ? schedule.trim() : 'Mon/Wed 10:00 AM',
      section: section ? section.trim() : 'Sec-A',
      semester: semester !== undefined ? String(semester) : '1',
      degreeProgramId: degreeProgramId || '',
      degreeProgramName: degreeProgramName || '',
      description: description ? description.trim() : ''
    });

    return res.status(201).json({ success: true, message: 'Course created successfully', course });
  } catch (error) {
    console.error('[Create Course Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to create course' });
  }
});

// PUT /api/courses/:id - Admin update course
router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.findById('courses', id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    const {
      code,
      title,
      department,
      credits,
      instructor,
      schedule,
      section,
      semester,
      degreeProgramId,
      description
    } = req.body;

    let degreeProgramName = existing.degreeProgramName;
    if (degreeProgramId !== undefined) {
      if (degreeProgramId) {
        const degree = db.findById('degreePrograms', degreeProgramId);
        degreeProgramName = degree ? degree.name : '';
      } else {
        degreeProgramName = '';
      }
    }

    const updates = {
      code: code !== undefined ? code.trim().toUpperCase() : existing.code,
      title: title !== undefined ? title.trim() : existing.title,
      department: department !== undefined ? department.trim() : existing.department,
      credits: credits !== undefined ? parseInt(credits, 10) : existing.credits,
      instructor: instructor !== undefined ? instructor.trim() : existing.instructor,
      schedule: schedule !== undefined ? schedule.trim() : existing.schedule,
      section: section !== undefined ? section.trim() : existing.section,
      semester: semester !== undefined ? String(semester) : existing.semester,
      degreeProgramId: degreeProgramId !== undefined ? degreeProgramId : existing.degreeProgramId,
      degreeProgramName,
      description: description !== undefined ? description.trim() : existing.description
    };

    const updatedCourse = db.update('courses', id, updates);

    return res.json({
      success: true,
      message: 'Course updated successfully',
      course: updatedCourse
    });
  } catch (error) {
    console.error('[Update Course Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update course' });
  }
});

// DELETE /api/courses/:id - Admin delete course
router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.findById('courses', id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    db.delete('courses', id);

    return res.json({
      success: true,
      message: `Course '${existing.code} - ${existing.title}' deleted successfully.`
    });
  } catch (error) {
    console.error('[Delete Course Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to delete course' });
  }
});

module.exports = router;

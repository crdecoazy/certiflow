const express = require('express');
const db = require('../database');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/degrees - List all degree programs with course counts
router.get('/', (req, res) => {
  try {
    const degrees = db.find('degreePrograms');
    const allCourses = db.find('courses');

    const enriched = degrees.map(deg => {
      const courses = allCourses.filter(c => c.degreeProgramId === deg.id || c.degreeProgramName === deg.name);
      return {
        ...deg,
        courseCount: courses.length,
        totalCreditsComputed: courses.reduce((sum, c) => sum + (parseInt(c.credits, 10) || 0), 0)
      };
    });

    return res.json({ success: true, count: enriched.length, degrees: enriched });
  } catch (error) {
    console.error('[Degrees Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch degree programs' });
  }
});

// GET /api/degrees/:id - Fetch single degree program with its courses
router.get('/:id', (req, res) => {
  try {
    const degree = db.findById('degreePrograms', req.params.id);
    if (!degree) {
      return res.status(404).json({ success: false, message: 'Degree program not found' });
    }

    const allCourses = db.find('courses');
    const courses = allCourses.filter(c => c.degreeProgramId === degree.id || c.degreeProgramName === degree.name);

    return res.json({
      success: true,
      degree: {
        ...degree,
        courses,
        courseCount: courses.length
      }
    });
  } catch (error) {
    console.error('[Degree Detail Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch degree program details' });
  }
});

// POST /api/degrees - Create new degree program (Admin only)
router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { name, code, department, durationYears, totalSemesters, totalCredits, description } = req.body;

    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Degree program name and code are required' });
    }

    const cleanCode = code.trim().toUpperCase();
    const existing = db.findOne('degreePrograms', { code: cleanCode });
    if (existing) {
      return res.status(400).json({ success: false, message: `A degree program with code '${cleanCode}' already exists.` });
    }

    const newDegree = db.insert('degreePrograms', {
      name: name.trim(),
      code: cleanCode,
      department: department ? department.trim() : 'Computer Science & Engineering',
      durationYears: parseInt(durationYears || '4', 10),
      totalSemesters: parseInt(totalSemesters || '8', 10),
      totalCredits: parseInt(totalCredits || '120', 10),
      description: description ? description.trim() : ''
    });

    return res.status(201).json({
      success: true,
      message: 'Degree program created successfully',
      degree: newDegree
    });
  } catch (error) {
    console.error('[Create Degree Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to create degree program' });
  }
});

// PUT /api/degrees/:id - Update degree program (Admin only)
router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.findById('degreePrograms', id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Degree program not found' });
    }

    const { name, code, department, durationYears, totalSemesters, totalCredits, description } = req.body;

    const updates = {
      name: name !== undefined ? name.trim() : existing.name,
      code: code !== undefined ? code.trim().toUpperCase() : existing.code,
      department: department !== undefined ? department.trim() : existing.department,
      durationYears: durationYears !== undefined ? parseInt(durationYears, 10) : existing.durationYears,
      totalSemesters: totalSemesters !== undefined ? parseInt(totalSemesters, 10) : existing.totalSemesters,
      totalCredits: totalCredits !== undefined ? parseInt(totalCredits, 10) : existing.totalCredits,
      description: description !== undefined ? description.trim() : existing.description
    };

    const updatedDegree = db.update('degreePrograms', id, updates);

    // If name changed, update cached degreeProgramName in courses
    if (name && name !== existing.name) {
      db.updateWhere('courses', { degreeProgramId: id }, { degreeProgramName: name.trim() });
    }

    return res.json({
      success: true,
      message: 'Degree program updated successfully',
      degree: updatedDegree
    });
  } catch (error) {
    console.error('[Update Degree Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update degree program' });
  }
});

// DELETE /api/degrees/:id - Delete degree program (Admin only)
router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const { id } = req.params;
    const existing = db.findById('degreePrograms', id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Degree program not found' });
    }

    db.delete('degreePrograms', id);

    // Unlink courses
    db.updateWhere('courses', { degreeProgramId: id }, { degreeProgramId: '', degreeProgramName: '' });

    return res.json({
      success: true,
      message: `Degree program '${existing.name}' deleted successfully.`
    });
  } catch (error) {
    console.error('[Delete Degree Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to delete degree program' });
  }
});

module.exports = router;

const express = require('express');
const db = require('../database');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/notifications - Return all platform notifications for all profiles
router.get('/', requireAuth, (req, res) => {
  try {
    const list = db.find('notifications') || [];

    // Sort newest first
    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const mapped = list.map(n => {
      const readBy = Array.isArray(n.readBy) ? n.readBy : [];
      const isReadForUser = readBy.includes(req.user.id) || (n.userId === req.user.id && n.isRead);
      return {
        ...n,
        isRead: !!isReadForUser
      };
    });

    const unreadCount = mapped.filter(n => !n.isRead).length;

    return res.json({ success: true, count: mapped.length, unreadCount, notifications: mapped });
  } catch (error) {
    console.error('[Notifications GET Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
});

// POST /api/notifications/:id/read - Mark notification as read for current user
router.post('/:id/read', requireAuth, (req, res) => {
  try {
    const notif = db.findById('notifications', req.params.id);
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    const readBy = Array.isArray(notif.readBy) ? [...notif.readBy] : [];
    if (!readBy.includes(req.user.id)) {
      readBy.push(req.user.id);
    }

    const updated = db.update('notifications', req.params.id, {
      readBy,
      isRead: true
    });

    return res.json({ success: true, notification: { ...updated, isRead: true } });
  } catch (error) {
    console.error('[Notifications Read Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update notification' });
  }
});

// POST /api/notifications/read-all - Mark all notifications as read for current user
router.post('/read-all', requireAuth, (req, res) => {
  try {
    const all = db.find('notifications') || [];
    all.forEach(n => {
      const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
      if (!readBy.includes(req.user.id)) {
        readBy.push(req.user.id);
        db.update('notifications', n.id, { readBy, isRead: true });
      }
    });

    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('[Notifications Read All Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to mark notifications' });
  }
});

module.exports = router;

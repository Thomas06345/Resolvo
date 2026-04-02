const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const adminController = require('../controllers/adminController');

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ msg: 'Access denied: Admin only' });
    }
    next();
};

// --- Dashboard Stats ---
router.get('/stats', auth, adminOnly, adminController.getDashboardStats);

// --- User Management ---
router.get('/users', auth, adminOnly, adminController.getUsers);
router.put('/users/:id', auth, adminOnly, adminController.updateUser);
router.delete('/users/:id', auth, adminOnly, adminController.deleteUser);

// --- Issue Management ---
router.get('/issues', auth, adminOnly, adminController.getAllIssues);
router.put('/issues/:id/status', auth, adminOnly, adminController.updateIssueStatus);
router.delete('/issues/:id', auth, adminOnly, adminController.deleteIssue);

// --- Invite Code Management ---
router.post('/invite-codes', auth, adminOnly, adminController.generateInviteCode);
router.get('/invite-codes', auth, adminOnly, adminController.getInviteCodes);
router.delete('/invite-codes/:id', auth, adminOnly, adminController.deleteInviteCode);

module.exports = router;

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const issueController = require('../controllers/issueController');
const multer = require('multer');
const path = require('path');

// Multer Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Create an Issue
router.post('/', auth, upload.single('proof'), issueController.createIssue);

// Get all issues for the current user
router.get('/', auth, issueController.getIssues);

router.get('/student', auth, issueController.getStudentIssues);
router.get('/faculty', auth, issueController.getFacultyIssues);
router.get('/hod', auth, issueController.getHodIssues);
router.get('/admin', auth, issueController.getAdminIssues);

// Escalate an Issue
router.put('/escalate/:id', auth, issueController.escalateIssue);

// Update status (In Progress, Resolved, etc.)
router.put('/status/:id', auth, issueController.updateStatus);

// Delete an Issue
router.delete('/:id', auth, issueController.deleteIssue);

// Temporary Cleanup: Delete all issues
router.delete('/cleanup/all', auth, async (req, res) => {
    if (req.user.role.toLowerCase() !== 'admin') {
        return res.status(401).json({ msg: 'Only Admin can perform cleanup' });
    }
    try {
        const Issue = require('../models/Issue');
        await Issue.deleteMany({});
        res.json({ msg: 'All existing issues deleted for schema refresh' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Upvote an Issue
router.post('/vote/:id', auth, issueController.voteIssue);

module.exports = router;
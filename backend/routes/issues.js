const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const issueController = require('../controllers/issueController');

// Create an Issue
router.post('/', auth, issueController.createIssue);

// Get all issues for the current user
router.get('/', auth, issueController.getIssues);

// Escalate an Issue
router.put('/escalate/:id', auth, issueController.escalateIssue);

// Resolve an Issue
router.put('/resolve/:id', auth, (req, res) => {
    req.body.status = 'Resolved';
    issueController.updateStatus(req, res);
});

module.exports = router;
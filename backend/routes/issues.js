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

// Upvote an Issue
router.put('/upvote/:id', auth, async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        if (issue.upvotedBy.includes(req.user.id)) {
            return res.status(400).json({ msg: 'You have already upvoted this issue' });
        }

        issue.upvotedBy.push(req.user.id);
        issue.votes += 1;
        await issue.save();
        res.json({ votes: issue.votes });
    } catch (err) {
        res.status(500).send('Server Error');
    }
});

// Resolve an Issue
router.put('/resolve/:id', auth, (req, res) => {
    req.body.status = 'Resolved';
    issueController.updateStatus(req, res);
});

module.exports = router;
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Issue = require('../models/Issue');
const User = require('../models/User');

// Create an Issue
router.post('/', auth, async (req, res) => {
    const { title, description } = req.body;

    try {
        const student = await User.findById(req.user.id);
        if (!student) return res.status(404).json({ msg: 'User not found' });

        // Automatically assign to Faculty Advisor based on student's department/section
        const advisor = await User.findOne({
            role: 'Faculty Advisor',
            department: student.department,
            section: student.section
        });

        const newIssue = new Issue({
            title,
            description,
            student: req.user.id,
            assignedTo: advisor ? advisor.id : null,
            history: [{ action: 'Created', actor: req.user.id }]
        });

        const issue = await newIssue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get all issues for the current user
router.get('/', auth, async (req, res) => {
    try {
        let issues;
        if (req.user.role === 'Student') {
            issues = await Issue.find({ student: req.user.id }).populate('assignedTo', 'name role');
        } else {
            issues = await Issue.find({ assignedTo: req.user.id }).populate('student', 'name structuredId');
        }
        res.json(issues);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Escalate an Issue
router.put('/escalate/:id', auth, async (req, res) => {
    try {
        let issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        // Check if user is the current assignee
        if (issue.assignedTo.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        let nextRole;
        if (issue.currentLevel === 'Faculty Advisor') {
            nextRole = 'HoD';
        } else if (issue.currentLevel === 'HoD') {
            nextRole = 'Admin';
        } else {
            return res.status(400).json({ msg: 'Cannot escalate further' });
        }

        // Find next level user in the same department
        const nextUser = await User.findOne({
            role: nextRole,
            department: (await User.findById(issue.student)).department
        });

        issue.currentLevel = nextRole;
        issue.assignedTo = nextUser ? nextUser.id : null;
        issue.status = 'Escalated';
        issue.history.push({ action: `Escalated to ${nextRole}`, actor: req.user.id });

        await issue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Resolve an Issue
router.put('/resolve/:id', auth, async (req, res) => {
    try {
        let issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        if (issue.assignedTo.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        issue.status = 'Resolved';
        issue.history.push({ action: 'Resolved', actor: req.user.id });

        await issue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
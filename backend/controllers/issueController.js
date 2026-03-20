const Issue = require('../models/Issue');
const User = require('../models/User');

exports.createIssue = async (req, res) => {
    // If it's a file upload (multer), the body fields are still accessible via req.body
    const { title, description, category } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    try {
        const student = await User.findById(req.user.id);
        if (!student) return res.status(404).json({ msg: 'User not found' });

        // Automatically assign to Faculty Advisor in the same department/class
        const advisor = await User.findOne({
            role: 'Faculty Advisor',
            department: student.department,
            class: student.class
        });

        const newIssue = new Issue({
            title,
            description,
            category,
            imageUrl,
            createdBy: req.user.id,
            assignedTo: advisor ? advisor.id : null,
            history: [{ action: 'Created', actor: req.user.id }]
        });

        const issue = await newIssue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getIssues = async (req, res) => {
    try {
        let issues;
        if (req.user.role === 'Student') {
            issues = await Issue.find({ createdBy: req.user.id }).populate('assignedTo', 'name role');
        } else {
            issues = await Issue.find({ assignedTo: req.user.id }).populate('createdBy', 'name username class batch');
        }
        res.json(issues);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.updateStatus = async (req, res) => {
    const { status } = req.body;
    try {
        let issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        if (issue.assignedTo.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        issue.status = status;
        issue.history.push({ action: `Status changed to ${status}`, actor: req.user.id });

        await issue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.escalateIssue = async (req, res) => {
    try {
        let issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        if (issue.assignedTo.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        let nextRole;
        if (req.user.role === 'Faculty Advisor') {
            nextRole = 'HoD';
        } else if (req.user.role === 'HoD') {
            nextRole = 'Admin';
        } else {
            return res.status(400).json({ msg: 'Cannot escalate further' });
        }

        const creator = await User.findById(issue.createdBy);
        const nextUser = await User.findOne({
            role: nextRole,
            department: creator.department
        });

        issue.assignedTo = nextUser ? nextUser.id : null;
        issue.status = 'In Progress';
        issue.history.push({ action: `Escalated to ${nextRole}`, actor: req.user.id });

        await issue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
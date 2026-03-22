const Issue = require('../models/Issue');
const User = require('../models/User');

exports.createIssue = async (req, res) => {
    // If it's a file upload (multer), the body fields are still accessible via req.body
    const { title, description, category, visibility } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    try {
        const student = await User.findById(req.user.id);
        if (!student) return res.status(404).json({ msg: 'User not found' });

        // Automatically assign to Faculty in the same department/class
        let advisor = await User.findOne({
            role: { $in: ['Faculty', 'Faculty Advisor'] },
            department: student.department,
            class: student.class
        });

        // Fallback 1: Any Faculty in the same department
        if (!advisor) {
            advisor = await User.findOne({
                role: { $in: ['Faculty', 'Faculty Advisor'] },
                department: student.department
            });
        }

        // Fallback 2: The HoD of the department
        if (!advisor) {
            advisor = await User.findOne({
                role: 'HoD',
                department: student.department
            });
        }

        const newIssue = new Issue({
            title,
            description,
            category,
            imageUrl,
            createdBy: req.user.id,
            department: student.department,
            class: student.class,
            assignedTo: advisor ? advisor.id : null,
            escalationLevel: 1,
            visibility: visibility || 'public',
            history: [{ action: 'Created and auto-assigned', actor: req.user.id }]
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
            const myIssues = await Issue.find({ createdBy: req.user.id })
                .populate('assignedTo', 'name role')
                .sort({ createdAt: -1 });
            const publicIssues = await Issue.find({ visibility: 'public' })
                .select('title category status votes createdAt')
                .sort({ votes: -1, createdAt: -1 });
            issues = [...myIssues, ...publicIssues];
        } else if (req.user.role === 'Faculty' || req.user.role === 'Faculty Advisor') {
            const studentIds = await User.find({ department: req.user.department, class: req.user.class }).distinct('_id');
            issues = await Issue.find({
                $or: [
                    { assignedTo: req.user.id },
                    { department: req.user.department, class: req.user.class, escalationLevel: 1 },
                    { createdBy: { $in: studentIds }, escalationLevel: 1 }
                ]
            }).populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        } else if (req.user.role === 'HoD') {
            const studentIds = await User.find({ department: req.user.department }).distinct('_id');
            issues = await Issue.find({
                $or: [
                    { assignedTo: req.user.id },
                    { department: req.user.department, escalationLevel: { $gte: 2 } },
                    { createdBy: { $in: studentIds }, escalationLevel: { $gte: 2 } }
                ]
            }).populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        } else if (req.user.role === 'Admin') {
            issues = await Issue.find().populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        } else {
            issues = await Issue.find({ assignedTo: req.user.id }).populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        }
        res.json(issues);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getStudentIssues = async (req, res) => {
    try {
        const myIssues = await Issue.find({ createdBy: req.user.id })
            .populate('assignedTo', 'name role')
            .sort({ createdAt: -1 });

        const publicIssues = await Issue.find({ 
            visibility: 'public', 
            createdBy: { $ne: req.user.id } 
        })
        .select('title category status votes createdAt')
        .sort({ votes: -1, createdAt: -1 });

        res.json({ myIssues, publicIssues });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.getFacultyIssues = async (req, res) => {
    try {
        const studentIds = await User.find({ department: req.user.department, class: req.user.class }).distinct('_id');
        const issues = await Issue.find({
            $or: [
                { assignedTo: req.user.id },
                { department: req.user.department, class: req.user.class, escalationLevel: 1 },
                { createdBy: { $in: studentIds }, escalationLevel: 1 }
            ]
        }).populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        res.json(issues);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.getHodIssues = async (req, res) => {
    try {
        const studentIds = await User.find({ department: req.user.department }).distinct('_id');
        const issues = await Issue.find({
            $or: [
                { assignedTo: req.user.id },
                { department: req.user.department, escalationLevel: { $gte: 2 } },
                { createdBy: { $in: studentIds }, escalationLevel: { $gte: 2 } }
            ]
        }).populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        res.json(issues);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.getAdminIssues = async (req, res) => {
    try {
        const issues = await Issue.find().populate('createdBy', 'username class batch'); // Removed 'name' for privacy
        res.json(issues);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.updateStatus = async (req, res) => {
    const { status } = req.body;
    try {
        let issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        // Authorization logic
        let isAuthorized = false;
        if (req.user.role === 'Admin') {
            isAuthorized = true;
        } else if (req.user.role === 'HoD' && issue.department === req.user.department) {
            // HoD can resolve if it's in their department and at least level 2 (forwarded to them)
            // Exception: If they are explicitly assigned to it
            if (issue.escalationLevel >= 2 || (issue.assignedTo && issue.assignedTo.toString() === req.user.id)) isAuthorized = true;
        } else if (['Faculty', 'Faculty Advisor'].includes(req.user.role) && 
                   (issue.assignedTo && issue.assignedTo.toString() === req.user.id || (issue.department === req.user.department && issue.class === req.user.class))) {
            // Faculty can resolve if it's level 1
            if (issue.escalationLevel === 1) isAuthorized = true;
        } else if (req.user.role === 'Student' && issue.createdBy.toString() === req.user.id) {
            isAuthorized = true;
        }

        if (!isAuthorized) {
            return res.status(401).json({ msg: 'Not authorized to update this issue at this escalation level' });
        }

        issue.status = status;
        issue.history.push({ action: `Status changed to ${status}`, actor: req.user.id });

        if (status === 'Resolved') {
            issue.assignedTo = null;
        }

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

        // Authorization check for escalation
        let isAuthorized = false;
        if (req.user.role === 'Admin') {
            isAuthorized = true;
        } else if (req.user.role === 'HoD' && issue.department === req.user.department) {
            // HoD can escalate (forward to Admin) if it's level 2
            if (issue.escalationLevel === 2 || (issue.assignedTo && issue.assignedTo.toString() === req.user.id)) isAuthorized = true;
        } else if (['Faculty', 'Faculty Advisor'].includes(req.user.role) && 
                   (issue.assignedTo && issue.assignedTo.toString() === req.user.id || (issue.department === req.user.department && issue.class === req.user.class))) {
            // Faculty can escalate (forward to HoD) if it's level 1
            if (issue.escalationLevel === 1) isAuthorized = true;
        }

        if (!isAuthorized) {
            return res.status(401).json({ msg: 'Not authorized to escalate this issue at this level' });
        }

        let nextRole;
        let nextEscalationLevel;
        if (req.user.role === 'Faculty' || req.user.role === 'Faculty Advisor') {
            nextRole = 'HoD';
            nextEscalationLevel = 2;
        } else if (req.user.role === 'HoD') {
            nextRole = 'Admin';
            nextEscalationLevel = 3;
        } else {
            return res.status(400).json({ msg: 'Cannot escalate further' });
        }

        let query = { role: nextRole };
        if (nextRole === 'HoD') {
            query.department = issue.department;
        }

        const nextUser = await User.findOne(query);

        if (nextUser) {
            issue.assignedTo = nextUser.id;
        } else if (nextRole === 'Admin') {
            // If no specific admin found, just clear assignment and it will show in admin pool
            issue.assignedTo = null;
        }

        issue.status = 'Forwarded';
        issue.escalationLevel = nextEscalationLevel;
        issue.history.push({ action: `Forwarded to ${nextRole} (Level ${nextEscalationLevel})`, actor: req.user.id });

        await issue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
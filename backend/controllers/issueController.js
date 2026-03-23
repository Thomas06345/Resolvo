const Issue = require('../models/Issue');
const User = require('../models/User');

exports.createIssue = async (req, res) => {
    // If it's a file upload (multer), the body fields are still accessible via req.body
    const { title, description, category, visibility } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    try {
        const student = await User.findById(req.user.id);
        if (!student) return res.status(404).json({ msg: 'User not found' });

        // Automatically assign to Faculty in the same department/section/batch
        let advisor = await User.findOne({
            role: 'faculty',
            department: student.department,
            section: student.section,
            batch: student.batch
        });

        // Fallback 1: The HoD of the department
        if (!advisor) {
            advisor = await User.findOne({
                role: 'hod',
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
            section: student.section,
            batch: student.batch,
            assignedTo: advisor ? advisor._id : null,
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
        const role = req.user.role.toLowerCase();

        if (role === 'student') {
            const myIssues = await Issue.find({ createdBy: req.user.id })
                .populate('assignedTo', 'name role')
                .sort({ createdAt: -1 });
            
            const publicIssues = await Issue.find({ 
                visibility: 'public',
                createdBy: { $ne: req.user.id }
            })
            .populate('createdBy', 'department section batch') // Only show limited info for privacy
            .sort({ votes: -1, createdAt: -1 });
            
            issues = { myIssues, publicIssues };
        } else if (role === 'faculty' || role === 'faculty advisor') {
            // Faculty sees issues assigned to them OR Level 1 issues in their class
            const studentIds = await User.find({ 
                department: req.user.department, 
                section: req.user.section,
                batch: req.user.batch
            }).distinct('_id');

            issues = await Issue.find({
                $or: [
                    { assignedTo: req.user.id },
                    { createdBy: { $in: studentIds } }
                ]
            }).populate('createdBy', 'department section batch').sort({ createdAt: -1 });
        } else if (role === 'hod') {
            // HoD sees all issues in their department
            const studentIds = await User.find({ department: req.user.department }).distinct('_id');
            issues = await Issue.find({
                $or: [
                    { department: req.user.department },
                    { createdBy: { $in: studentIds } }
                ]
            }).populate('createdBy', 'department section batch').sort({ createdAt: -1 });
        } else if (role === 'admin') {
            // Admin sees everything
            issues = await Issue.find().populate('createdBy', 'name email department section batch').sort({ createdAt: -1 });
        } else {
            issues = await Issue.find({ assignedTo: req.user.id }).populate('createdBy', 'department section batch').sort({ createdAt: -1 });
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
        let query = {
            $or: [
                { assignedTo: req.user.id },
                { department: req.user.department, escalationLevel: 1 }
            ]
        };

        // If they have a specific class, filter to that as well
        if (req.user.class) {
            query.$or[1].class = req.user.class;
        }

        // Also show issues by students in the same class/department
        let studentQuery = { department: req.user.department };
        if (req.user.class) {
            studentQuery.class = req.user.class;
        }

        const studentIds = await User.find(studentQuery).distinct('_id');
        // Include escalated issues (level 2+) so faculty still see class issues after forwarding to HoD
        query.$or.push({ createdBy: { $in: studentIds } });

        const issues = await Issue.find(query).populate('createdBy', 'username class batch').sort({ createdAt: -1 });
        res.json(issues);
    } catch (err) {
        console.error('getFacultyIssues error:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.getHodIssues = async (req, res) => {
    try {
        // HoD sees all issues in their department, regardless of level
        // This gives them full visibility as requested
        const studentIds = await User.find({ department: req.user.department }).distinct('_id');
        const issues = await Issue.find({
            $or: [
                { assignedTo: req.user.id },
                { department: req.user.department },
                { createdBy: { $in: studentIds } }
            ]
        }).populate('createdBy', 'username class batch').sort({ createdAt: -1 });
        res.json(issues);
    } catch (err) {
        console.error('getHodIssues error:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.deleteIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        // Only the creator or an Admin can delete
        if (issue.createdBy.toString() !== req.user.id && req.user.role !== 'Admin') {
            return res.status(401).json({ msg: 'Not authorized to delete this issue' });
        }

        await Issue.findByIdAndDelete(req.params.id);
         res.json({ msg: 'Issue removed' });
    } catch (err) {
        console.error('deleteIssue error:', err.message);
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
            // HoD can resolve at level 2 (with HoD). At level 3+ the issue is with Admin — HoD cannot resolve.
            if (issue.escalationLevel >= 3) {
                isAuthorized = false;
            } else if (issue.escalationLevel >= 2 || (issue.assignedTo && issue.assignedTo.toString() === req.user.id)) {
                isAuthorized = true;
            }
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

exports.voteIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        if (issue.visibility !== 'public') {
            return res.status(400).json({ msg: 'Cannot vote on private issues' });
        }

        // Check if already upvoted
        if (issue.upvotedBy.includes(req.user.id)) {
            // Remove vote (toggle)
            issue.upvotedBy = issue.upvotedBy.filter(id => id.toString() !== req.user.id);
            issue.votes = Math.max(0, issue.votes - 1);
            await issue.save();
            return res.json({ msg: 'Vote removed', votes: issue.votes });
        }

        // Add vote
        issue.upvotedBy.push(req.user.id);
        issue.votes += 1;
        await issue.save();
        res.json({ msg: 'Voted successfully', votes: issue.votes });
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
        let nextEscalationLevel = issue.escalationLevel + 1;
        let nextRole = '';

        if (req.user.role === 'admin') {
            isAuthorized = true;
        } else if (req.user.role === 'hod' && issue.department === req.user.department) {
            // HoD can escalate to Admin (Level 3)
            if (issue.escalationLevel === 2) {
                isAuthorized = true;
                nextRole = 'Admin';
            }
        } else if (['faculty', 'faculty advisor'].includes(req.user.role.toLowerCase())) {
            // Faculty can escalate to HoD (Level 2)
            if (issue.escalationLevel === 1) {
                isAuthorized = true;
                nextRole = 'HoD';
            }
        }

        if (!isAuthorized) {
            return res.status(401).json({ msg: 'Not authorized to escalate this issue further' });
        }

        if (nextEscalationLevel > 3) {
            return res.status(400).json({ msg: 'Issue is already at maximum escalation level' });
        }

        // Assign to next authority if possible
        if (nextRole === 'HoD') {
            const hod = await User.findOne({ role: 'hod', department: issue.department });
            if (hod) issue.assignedTo = hod._id;
        } else if (nextRole === 'Admin') {
            const admin = await User.findOne({ role: 'admin' });
            if (admin) issue.assignedTo = admin._id;
        }

        issue.status = 'Forwarded';
        issue.escalationLevel = nextEscalationLevel;
        issue.history.push({ action: `Forwarded to ${nextRole || 'next level'}`, actor: req.user.id });

        await issue.save();
        res.json(issue);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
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
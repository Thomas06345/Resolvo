const Issue = require('../models/Issue');
const User = require('../models/User');

exports.createIssue = async (req, res) => {
    // If it's a file upload (multer), the body fields are still accessible via req.body
    const { title, description, category, visibility } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    // Validation
    if (!title || title.trim().length < 10) {
        return res.status(400).json({ msg: 'Issue title must be at least 10 characters long and meaningful' });
    }
    if (!description || description.trim().length < 20) {
        return res.status(400).json({ msg: 'Please provide a detailed description (at least 20 characters)' });
    }

    try {
        const student = await User.findById(req.user.id);
        if (!student) return res.status(404).json({ msg: 'User not found' });

        // Normalize department to uppercase
        const deptUpper = student.department ? student.department.trim().toUpperCase() : 'N/A';
        const sectionUpper = student.section ? student.section.trim().toUpperCase() : 'N/A';

        // Automatically assign to Faculty in the same department/section/batch
        let advisor = await User.findOne({
            role: 'faculty',
            department: { $regex: new RegExp(`^${deptUpper}$`, 'i') },
            section: { $regex: new RegExp(`^${sectionUpper}$`, 'i') },
            batch: student.batch
        });

        // Fallback: The HoD of the department
        if (!advisor) {
            advisor = await User.findOne({
                role: 'hod',
                department: { $regex: new RegExp(`^${deptUpper}$`, 'i') }
            });
        }

        const newIssue = new Issue({
            title: title.trim(),
            description: description.trim(),
            category,
            imageUrl,
            createdBy: req.user.id,
            department: deptUpper,
            section: sectionUpper,
            batch: student.batch,
            assignedTo: advisor ? advisor._id : null,
            escalationLevel: 1, // 1 = Faculty review
            visibility: visibility || 'public',
            history: [{ action: 'Created and auto-assigned', actor: req.user.id }]
        });

        const issue = await newIssue.save();
        res.json(issue);
    } catch (err) {
        console.error('createIssue error:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.getIssues = async (req, res) => {
    try {
        const role = (req.user.role || '').toLowerCase();
        if (role === 'student') return exports.getStudentIssues(req, res);
        if (role === 'faculty' || role === 'faculty advisor') return exports.getFacultyIssues(req, res);
        if (role === 'hod') return exports.getHodIssues(req, res);
        if (role === 'admin') return exports.getAdminIssues(req, res);
        
        // Fallback for unknown roles
        const issues = await Issue.find({ assignedTo: req.user.id })
            .populate('createdBy', 'department section batch')
            .sort({ createdAt: -1 });
        res.json(issues);
    } catch (err) {
        console.error('getIssues error:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.getStudentIssues = async (req, res) => {
    try {
        const myIssues = await Issue.find({ createdBy: req.user.id })
            .populate('assignedTo', 'name role')
            .sort({ createdAt: -1 });

        const stats = {
            total: myIssues.filter(i => i.status !== 'Deleted').length,
            pending: myIssues.filter(i => i.status === 'Pending').length,
            inProgress: myIssues.filter(i => i.status === 'In Progress').length,
            resolved: myIssues.filter(i => i.status === 'Resolved').length
        };

        const publicIssues = await Issue.find({ 
            visibility: 'public', 
            createdBy: { $ne: req.user.id },
            status: { $ne: 'Deleted' },
            title: { $regex: /^.{10,}$/ }
        })
        .populate('createdBy', 'department section batch')
        .sort({ votes: -1, createdAt: -1 });

        res.json({ myIssues, publicIssues, stats });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.getFacultyIssues = async (req, res) => {
    try {
        let { department, section } = req.user;
        console.log(`[BACKEND] getFacultyIssues called for User: ${req.user.id}, Role: ${req.user.role}`);
        
        if (!department || !section) {
            const user = await User.findById(req.user.id).select('department section');
            if (user) {
                department = user.department;
                section = user.section;
            }
        }

        console.log(`[BACKEND] Filtering Faculty issues for Dept: ${department}, Section: ${section}`);

        if (!department || !section) {
            return res.json({ issues: [], stats: { total: 0, pending: 0, inProgress: 0, resolved: 0 } });
        }

        const issues = await Issue.find({
            department: { $regex: new RegExp(`^${department.trim()}$`, 'i') },
            section: { $regex: new RegExp(`^${section.trim()}$`, 'i') },
            escalationLevel: 1,
            status: { $ne: 'Deleted' }
        })
        .populate('createdBy', 'role department section batch')
        .sort({ createdAt: -1 });

        console.log(`[BACKEND] Found ${issues.length} issues for Faculty`);

        const stats = {
            total: issues.length,
            pending: issues.filter(i => i.status === 'Pending').length,
            inProgress: issues.filter(i => i.status === 'In Progress').length,
            resolved: issues.filter(i => i.status === 'Resolved').length
        };

        res.json({ issues, stats });
    } catch (err) {
        console.error('[ERROR] getFacultyIssues:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.getHodIssues = async (req, res) => {
    try {
        let dept = req.user.department;
        console.log(`[BACKEND] getHodIssues called for User: ${req.user.id}, Role: ${req.user.role}`);
        
        if (!dept) {
            const user = await User.findById(req.user.id).select('department');
            dept = user && user.department;
        }

        console.log(`[BACKEND] Filtering HOD issues for Dept: ${dept}`);

        if (!dept) {
            return res.json({ issues: [], stats: { total: 0, pending: 0, inProgress: 0, resolved: 0 } });
        }

        const deptTrimmed = dept.trim();
        const issues = await Issue.find({
            department: { $regex: new RegExp(`^${deptTrimmed}$`, 'i') },
            escalationLevel: { $gte: 2 },
            status: { $ne: 'Deleted' }
        })
            .populate('createdBy', 'role department section batch')
            .sort({ createdAt: -1 });

        console.log(`[BACKEND] Found ${issues.length} issues for HOD in Dept: ${deptTrimmed}`);

        const stats = {
            total: issues.length,
            pending: issues.filter(i => i.status === 'Pending').length,
            inProgress: issues.filter(i => i.status === 'In Progress').length,
            resolved: issues.filter(i => i.status === 'Resolved').length
        };

        res.json({ issues, stats });
    } catch (err) {
        console.error('[ERROR] getHodIssues:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.deleteIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });

        // Only the creator or an Admin can delete
        const isAdmin = req.user.role.toLowerCase() === 'admin';
        const isOwner = issue.createdBy && issue.createdBy.toString() === req.user.id;

        if (!isOwner && !isAdmin) {
            return res.status(401).json({ msg: 'Not authorized to delete this issue' });
        }
        if (issue.status === 'Deleted') {
            return res.status(400).json({ msg: 'This issue was removed by an administrator' });
        }

        await Issue.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Issue permanently removed' });
    } catch (err) {
        console.error('deleteIssue error:', err.message);
        res.status(500).send('Server Error');
    }
};

exports.getAdminIssues = async (req, res) => {
    try {
        const issues = await Issue.find()
            .populate('createdBy', 'role department section batch') // Strict privacy
            .sort({ createdAt: -1 });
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
        if (issue.status === 'Deleted') {
            return res.status(400).json({ msg: 'Cannot update a removed issue' });
        }

        // Authorization logic (JWT stores roles lowercase: faculty, hod, admin, student)
        const role = (req.user.role || '').toLowerCase();
        let isAuthorized = false;
        if (role === 'admin') {
            isAuthorized = true;
        } else if (role === 'hod' && issue.department === req.user.department) {
            if (issue.escalationLevel >= 3) {
                isAuthorized = false;
            } else if (issue.escalationLevel >= 2 || (issue.assignedTo && issue.assignedTo.toString() === req.user.id)) {
                isAuthorized = true;
            }
        } else if (role === 'faculty' || role === 'faculty advisor') {
            if (issue.escalationLevel === 1) {
                const assignedMatch = issue.assignedTo && issue.assignedTo.toString() === req.user.id;
                const classMatch =
                    issue.department === req.user.department &&
                    issue.section === req.user.section &&
                    issue.batch === req.user.batch;
                isAuthorized = assignedMatch || classMatch;
            }
        } else if (role === 'student' && issue.createdBy.toString() === req.user.id) {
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
        if (issue.status === 'Deleted') {
            return res.status(400).json({ msg: 'Cannot vote on removed issues' });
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

        // Prevent escalation if issue is resolved
        if (issue.status === 'Resolved') {
            return res.status(400).json({ msg: 'Cannot escalate a resolved issue' });
        }
        if (issue.status === 'Deleted') {
            return res.status(400).json({ msg: 'Cannot escalate a removed issue' });
        }

        // Authorization check for escalation
        let isAuthorized = false;
        let nextEscalationLevel = issue.escalationLevel + 1;
        let nextRole = '';
        let newStatus = '';

        const role = req.user.role.toLowerCase();

        if (role === 'admin') {
            isAuthorized = true;
            nextRole = 'Admin';
            newStatus = 'Escalated';
        } else if (role === 'hod' && issue.department === req.user.department) {
            // HoD can only escalate from Level 2 to Level 3 (Admin)
            if (issue.escalationLevel === 2) {
                isAuthorized = true;
                nextRole = 'Admin';
                newStatus = 'Escalated';
            }
        } else if (['faculty', 'faculty advisor'].includes(role)) {
            // Faculty can only escalate from Level 1 to Level 2 (HoD)
            if (issue.escalationLevel === 1) {
                isAuthorized = true;
                nextRole = 'HoD';
                newStatus = 'Escalated';
            }
        }

        if (!isAuthorized) {
            return res.status(401).json({ msg: 'Not authorized to escalate this issue at this level' });
        }

        if (nextEscalationLevel > 3) {
            return res.status(400).json({ msg: 'Issue is already at maximum escalation level' });
        }

        // Assign to next authority if possible
        if (nextRole === 'HoD') {
            const deptUpper = issue.department.trim().toUpperCase();
            const hod = await User.findOne({ 
                role: 'hod', 
                department: { $regex: new RegExp(`^${deptUpper}$`, 'i') } 
            });
            if (hod) issue.assignedTo = hod._id;
            newStatus = 'Forwarded to HOD';
            console.log(`[ESCALATION] Issue ${issue._id} (Dept: ${deptUpper}) forwarding to HOD: ${hod ? hod._id : 'NOT_FOUND'}`);
        } else if (nextRole === 'Admin') {
            const admin = await User.findOne({ role: 'admin' });
            if (admin) issue.assignedTo = admin._id;
            newStatus = 'Forwarded to Admin';
            console.log(`[ESCALATION] Issue ${issue._id} forwarding to Admin: ${admin ? admin._id : 'NOT_FOUND'}`);
        }

        issue.status = newStatus || 'Forwarded';
        issue.escalationLevel = nextEscalationLevel;
        issue.history.push({ 
            action: `Forwarded to ${nextRole} (Level ${nextEscalationLevel})`, 
            actor: req.user.id 
        });

        await issue.save();
        console.log(`[SUCCESS] Issue ${issue._id} escalated to Level ${issue.escalationLevel}, Status: ${issue.status}`);
        res.json(issue);
    } catch (err) {
        console.error('[ERROR] escalateIssue:', err.message);
        res.status(500).send('Server Error');
    }
};
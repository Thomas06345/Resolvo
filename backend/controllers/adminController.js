const User = require('../models/User');
const Issue = require('../models/Issue');
const InviteCode = require('../models/InviteCode');
const crypto = require('crypto');

// --- Dashboard Stats ---
// Counts are global: all users; all issues across escalation levels 1 (faculty), 2 (HoD), 3 (admin).
exports.getDashboardStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalIssues = await Issue.countDocuments({ status: { $ne: 'Deleted' } });
        const resolvedIssues = await Issue.countDocuments({ status: 'Resolved' });
        const pendingIssues = await Issue.countDocuments({
            status: { $nin: ['Resolved', 'Deleted'] }
        });

        res.json({
            totalUsers,
            totalIssues,
            pendingIssues,
            resolvedIssues
        });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

// --- User Management ---
exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const userToDelete = await User.findById(req.params.id);
        if (!userToDelete) return res.status(404).json({ msg: 'User not found' });
        
        if (userToDelete.role === 'admin') {
            return res.status(403).json({ msg: 'Cannot delete the admin account' });
        }

        // Handle orphaned issues: Mark as anonymous but preserve class metadata
        await Issue.updateMany(
            { createdBy: req.params.id },
            { 
                $set: { 
                    createdBy: null,
                    // metadata (department, section, batch) is already on the issue object
                } 
            }
        );

        await User.findByIdAndDelete(req.params.id);
        res.json({ msg: 'User deleted and associated issues marked as anonymous' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
};

// --- Issue Management ---
exports.getAllIssues = async (req, res) => {
    try {
        // Strict Privacy: Removed 'name' and 'email' from populate
        const issues = await Issue.find()
            .populate('createdBy', 'role department section batch') 
            .sort({ createdAt: -1 });
        res.json(issues);
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.deleteIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });
        if (issue.status === 'Deleted') {
            return res.status(400).json({ msg: 'Issue already removed' });
        }
        issue.status = 'Deleted';
        issue.history.push({
            action: 'Removed by administrator',
            actor: req.user.id
        });
        await issue.save();
        res.json({ msg: 'Issue marked as deleted', issue });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.updateIssueStatus = async (req, res) => {
    const { status } = req.body;
    try {
        let issue = await Issue.findById(req.params.id);
        if (!issue) return res.status(404).json({ msg: 'Issue not found' });
        if (issue.status === 'Deleted') {
            return res.status(400).json({ msg: 'Cannot update a removed issue' });
        }
        if (status === 'Deleted') {
            return res.status(400).json({ msg: 'Use delete to remove an issue' });
        }

        issue.status = status;
        issue.history.push({ action: `Status changed to ${status}`, actor: req.user.id });
        await issue.save();
        res.json(issue);
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.updateUser = async (req, res) => {
    const { name, department, section, batch } = req.body;
    try {
        let user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        if (name) user.name = name;
        if (department) user.department = department;
        if (section) user.section = section;
        if (batch) user.batch = batch;

        await user.save();
        res.json(user);
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

// --- Invite Code Management ---
exports.generateInviteCode = async (req, res) => {
    const { role, department, section, batch, expiresAt } = req.body;
    
    try {
        const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
        let code = '';
        
        if (role === 'student') {
            code = `STU-${department}-${batch}-${section}-${randomSuffix}`;
        } else if (role === 'faculty') {
            code = `FAC-${department}-${section}-${batch}-${randomSuffix}`;
        } else if (role === 'hod') {
            code = `HOD-${department}-${randomSuffix}`;
        } else if (role === 'admin') {
            code = `ADM-MASTER-${randomSuffix}`;
        } else {
            return res.status(400).json({ msg: 'Invalid role for invite code' });
        }

        const newCode = new InviteCode({
            code,
            role,
            department: role === 'admin' ? null : department,
            section: (role === 'student' || role === 'faculty') ? section : null,
            batch: (role === 'student' || role === 'faculty') ? batch : null,
            createdBy: req.user.id,
            expiresAt: expiresAt || null
        });

        await newCode.save();
        res.json(newCode);
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.getInviteCodes = async (req, res) => {
    try {
        const codes = await InviteCode.find().sort({ createdAt: -1 });
        res.json(codes);
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.deleteInviteCode = async (req, res) => {
    try {
        await InviteCode.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Invite code deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

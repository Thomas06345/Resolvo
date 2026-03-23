const User = require('../models/User');
const Issue = require('../models/Issue');
const InviteCode = require('../models/InviteCode');
const crypto = require('crypto');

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
        await User.findByIdAndDelete(req.params.id);
        res.json({ msg: 'User deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

// --- Issue Management ---
exports.getAllIssues = async (req, res) => {
    try {
        const issues = await Issue.find().populate('createdBy', 'name email').sort({ createdAt: -1 });
        res.json(issues);
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.deleteIssue = async (req, res) => {
    try {
        await Issue.findByIdAndDelete(req.params.id);
        res.json({ msg: 'Issue deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
};

// --- Invite Code Management ---
exports.generateInviteCode = async (req, res) => {
    const { role, department, section, batch } = req.body;
    
    try {
        const randomSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
        let code = '';
        
        if (role === 'faculty') {
            code = `FAC-${department}-${section}-${batch}-${randomSuffix}`;
        } else if (role === 'hod') {
            code = `HOD-${department}-${randomSuffix}`;
        } else {
            return res.status(400).json({ msg: 'Invalid role for invite code' });
        }

        const newCode = new InviteCode({
            code,
            role,
            department,
            section,
            batch,
            createdBy: req.user.id
        });

        await newCode.save();
        res.json(newCode);
    } catch (err) {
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

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const InviteCode = require('../models/InviteCode');

exports.register = async (req, res) => {
    const { name, email, password, role, inviteCode, department, section, batch } = req.body;
    const username = email; // Using email as username for simplicity

    try {
        // 1. Check if user already exists
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        // 2. Role-based logic
        let finalData = { name, email, username, role, password };

        if (role === 'admin') {
            const adminExists = await User.findOne({ role: 'admin' });
            if (adminExists) return res.status(400).json({ msg: 'Admin already exists' });
        } 
        else if (role === 'student') {
            if (!email.endsWith('@sjcet.ac.in')) {
                return res.status(400).json({ msg: 'Only @sjcet.ac.in emails allowed for students' });
            }
            finalData.department = department;
            finalData.section = section;
            finalData.batch = batch;
        } 
        else if (role === 'faculty' || role === 'hod') {
            if (!inviteCode) return res.status(400).json({ msg: 'Invite code required' });
            
            const codeDoc = await InviteCode.findOne({ code: inviteCode, role, isUsed: false });
            if (!codeDoc) return res.status(400).json({ msg: 'Invalid or used invite code' });

            if (role === 'hod') {
                const existingHod = await User.findOne({ role: 'hod', department: codeDoc.department });
                if (existingHod) return res.status(400).json({ msg: `HOD already exists for ${codeDoc.department}` });
            }

            finalData.department = codeDoc.department;
            finalData.section = codeDoc.section;
            finalData.batch = codeDoc.batch;
            
            // Mark code as used
            codeDoc.isUsed = true;
            await codeDoc.save();
        } else {
            return res.status(400).json({ msg: 'Invalid role' });
        }

        // 3. Create User
        user = new User(finalData);
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        await user.save();

        // 4. Return JWT
        const payload = { 
            user: { 
                id: user.id, 
                role: user.role,
                department: user.department,
                section: user.section,
                batch: user.batch
            } 
        };

        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
            if (err) throw err;
            res.json({ 
                token, 
                user: { 
                    id: user.id, 
                    name: user.name, 
                    email: user.email,
                    role: user.role,
                    department: user.department,
                    section: user.section,
                    batch: user.batch
                } 
            });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        let user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        const payload = { 
            user: { 
                id: user.id, 
                role: user.role,
                department: user.department,
                section: user.section,
                batch: user.batch
            } 
        };

        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
            if (err) throw err;
            res.json({ 
                token, 
                user: { 
                    id: user.id, 
                    name: user.name, 
                    email: user.email,
                    role: user.role,
                    department: user.department,
                    section: user.section,
                    batch: user.batch
                } 
            });
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ msg: 'Server Error' });
    }
};

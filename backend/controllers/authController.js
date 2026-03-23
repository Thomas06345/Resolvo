const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const InviteCode = require('../models/InviteCode');

// Password Validation Helper
const validatePassword = (password) => {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return password.length >= minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar;
};

exports.register = async (req, res) => {
    const { name, email, password, inviteCode, role: selectedRole } = req.body;
    const username = email;

    try {
        // 1. Password validation
        if (!validatePassword(password)) {
            return res.status(400).json({ 
                msg: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.' 
            });
        }

        // 2. Check if user already exists
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        // 3. Validate Invite Code
        if (!inviteCode) return res.status(400).json({ msg: 'Invite code is required' });
        const invite = await InviteCode.findOne({ code: inviteCode, isUsed: false });
        
        if (!invite) return res.status(400).json({ msg: 'Invalid or already used invite code' });
        
        // --- ROLE MATCHING CHECK ---
        if (selectedRole !== invite.role) {
            return res.status(400).json({ msg: 'Selected role does not match the provided invite code' });
        }

        if (invite.expiresAt && new Date() > invite.expiresAt) {
            return res.status(400).json({ msg: 'Invite code has expired' });
        }

        const role = invite.role;

        // 4. Role-based logic and uniqueness checks
        let finalData = { name, email, username, role, password };

        if (role === 'admin') {
            const adminExists = await User.findOne({ role: 'admin' });
            // Temporary: Allow replacing existing admin named "nidhish" if necessary
            // In a production environment, you would use a migration script or direct DB access
            if (adminExists) {
                if (adminExists.email !== 'admin@resolvo.com') {
                    // This is likely an old/incorrect admin account, we will allow the new one
                    // to be created if it uses the correct email admin@resolvo.com
                    console.log('Old admin found, allowing new admin creation with official email');
                } else {
                    return res.status(400).json({ msg: 'Admin already exists' });
                }
            }
            if (email !== 'admin@resolvo.com') {
                return res.status(400).json({ msg: 'Invalid admin email address' });
            }
            finalData.department = null;
            finalData.section = null;
            finalData.batch = null;
        } 
        else if (role === 'student') {
            if (!email.endsWith('@sjcet.ac.in')) {
                return res.status(400).json({ msg: 'Students must use @sjcet.ac.in email' });
            }
            finalData.department = invite.department;
            finalData.section = invite.section;
            finalData.batch = invite.batch;
        } 
        else if (role === 'faculty' || role === 'hod') {
            // Faculty/HoD email validation (can be customized)
            if (!email.includes('@')) {
                return res.status(400).json({ msg: 'Invalid official email address' });
            }

            if (role === 'hod') {
                const existingHod = await User.findOne({ role: 'hod', department: invite.department });
                if (existingHod) return res.status(400).json({ msg: `HOD already exists for ${invite.department}` });
            }

            finalData.department = invite.department;
            finalData.section = invite.section;
            finalData.batch = invite.batch;
        }

        // 5. Create User
        user = new User(finalData);
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        await user.save();

        // 6. Mark Invite Code as used
        invite.isUsed = true;
        await invite.save();

        // 7. Return JWT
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


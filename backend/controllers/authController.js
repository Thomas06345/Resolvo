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
    const { name, email, password, inviteCode, role: selectedRole, department, section, batch } = req.body;
    const username = email;

    try {
        // 1. Email Domain Check
        if (!email.endsWith('@sjcetpalai.ac.in') && email !== 'admin@resolvo.com') {
            return res.status(400).json({ msg: 'Only @sjcetpalai.ac.in emails allowed' });
        }

        // 2. Password validation
        if (!validatePassword(password)) {
            return res.status(400).json({ 
                msg: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.' 
            });
        }

        // 3. Check if user already exists
        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        // 4. Validate Invite Code
        if (!inviteCode) return res.status(400).json({ msg: 'Invite code is required' });
        const invite = await InviteCode.findOne({ code: inviteCode, isUsed: false });
        
        if (!invite) return res.status(400).json({ msg: 'Invalid or already used invite code' });
        
        // --- STRICT VALIDATION: Code must match role + details ---
        if (selectedRole !== invite.role) {
            return res.status(400).json({ msg: 'Selected role does not match invite code' });
        }
        if (invite.department && department !== invite.department) {
            return res.status(400).json({ msg: 'Department does not match invite code' });
        }
        if (invite.section && section !== invite.section) {
            return res.status(400).json({ msg: 'Section does not match invite code' });
        }
        if (invite.batch && batch !== invite.batch) {
            return res.status(400).json({ msg: 'Batch does not match invite code' });
        }

        const role = invite.role;

        // 5. Constraint Rules (HOD & Faculty limits)
        let finalData = { name, email, username, role, password, department, section, batch, inviteCode };

        if (role === 'hod') {
            const existingHod = await User.findOne({ role: 'hod', department });
            if (existingHod) return res.status(400).json({ msg: 'HOD already exists for this department' });
        } 
        else if (role === 'faculty') {
            const facultyCount = await User.countDocuments({ role: 'faculty', department, section, batch });
            if (facultyCount >= 3) {
                return res.status(400).json({ msg: 'Maximum faculty limit (3) reached for this class' });
            }
        }

        // 6. Create User
        user = new User(finalData);
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        await user.save();

        // 7. Mark Invite Code as used
        invite.isUsed = true;
        await invite.save();

        // 8. Return JWT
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
    const { email, password, inviteCode } = req.body;

    try {
        // --- 🛑 SPECIAL ADMIN LOGIN (NO SIGNUP REQUIRED) ---
        if (email === 'admin@resolvo.com' && password === 'Admin@123') {
            let adminUser = await User.findOne({ email: 'admin@resolvo.com', role: 'admin' });
            
            // Auto-create Admin if doesn't exist
            if (!adminUser) {
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash('Admin@123', salt);
                adminUser = new User({
                    name: 'System Admin',
                    email: 'admin@resolvo.com',
                    username: 'admin@resolvo.com',
                    password: hashedPassword,
                    role: 'admin'
                });
                await adminUser.save();
            }
            
            const payload = { user: { id: adminUser.id, role: 'admin' } };
            const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });
            return res.json({ token, user: adminUser });
        }

        // --- REGULAR USER LOGIN ---
        let user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        // Validate Invite Code (Required for regular users)
        const invite = await InviteCode.findOne({ code: inviteCode });
        if (!invite) return res.status(400).json({ msg: 'Invalid Invite Code' });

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


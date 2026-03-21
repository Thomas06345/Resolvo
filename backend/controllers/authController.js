const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.register = async (req, res) => {
    console.log('Registration attempt:', req.body);
    const { name, username, email, password, role, department, class: userClass, batch } = req.body;

    try {
        let user = await User.findOne({ $or: [{ email }, { username }] });
        if (user) return res.status(400).json({ msg: 'User already exists' });

        user = new User({ name, username, email, password, role, department, class: userClass, batch });

        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);

        await user.save();

        const payload = { 
            user: { 
                id: user.id, 
                role: user.role,
                department: user.department,
                class: user.class
            } 
        };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
            if (err) throw err;
            res.json({ 
                token, 
                user: { 
                    id: user.id, 
                    name: user.name, 
                    username: user.username,
                    email: user.email,
                    role: user.role,
                    department: user.department,
                    class: user.class,
                    batch: user.batch
                } 
            });
        });
    } catch (err) {
        console.error('Registration Error:', err.message);
        res.status(500).json({ msg: 'Server Error: ' + err.message });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        let user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

        const userResponse = {
            id: user.id,
            name: user.name,
            username: user.username,
            email: user.email,
            role: user.role,
            department: user.department,
            class: user.class,
            batch: user.batch
        };

        const payload = { 
            user: { 
                id: user.id, 
                role: user.role,
                department: user.department,
                class: user.class
            } 
        };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' }, (err, token) => {
            if (err) throw err;
            res.json({ token, user: userResponse });
        });
    } catch (err) {
        console.error('Login Error:', err.message);
        res.status(500).json({ msg: 'Server Error: ' + err.message });
    }
};
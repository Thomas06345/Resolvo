const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Register User
const InviteCode = require('../models/InviteCode');
const crypto = require('crypto');

// Public route to generate an invite code during signup
router.post('/generate-invite', async (req, res) => {
    const { role, department, section, batch } = req.body;
    try {
        const random = crypto.randomBytes(3).toString('hex').toUpperCase();
        let code = '';
        if (role === 'student') code = `STU-${department}-${batch}-${section}-${random}`;
        else if (role === 'faculty') code = `FAC-${department}-${section}-${batch}-${random}`;
        else if (role === 'hod') code = `HOD-${department}-${random}`;
        else return res.status(400).json({ msg: 'Invalid role' });

        const newInvite = new InviteCode({
            code,
            role,
            department,
            section,
            batch,
            isUsed: false
        });
        await newInvite.save();
        res.json({ code });
    } catch (err) {
        res.status(500).json({ msg: 'Server Error' });
    }
});

router.post('/register', authController.register);

// Login User
router.post('/login', authController.login);

module.exports = router;
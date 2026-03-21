const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userController = require('../controllers/userController');

// Get all users (Admin only)
router.get('/', auth, async (req, res, next) => {
    if (req.user.role !== 'Admin') {
        return res.status(401).json({ msg: 'Not authorized' });
    }
    next();
}, userController.getAllUsers);

// Update user profile
router.put('/profile', auth, userController.updateProfile);

// Change password
router.put('/change-password', auth, userController.changePassword);

module.exports = router;
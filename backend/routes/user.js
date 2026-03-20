const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userController = require('../controllers/userController');

// Update user profile
router.put('/profile', auth, userController.updateProfile);

module.exports = router;
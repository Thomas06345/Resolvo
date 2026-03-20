const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const feedbackController = require('../controllers/feedbackController');

// Submit Feedback
router.post('/', auth, feedbackController.submitFeedback);

// Get Feedback Summary
router.get('/summary', auth, feedbackController.getFeedbackSummary);

module.exports = router;
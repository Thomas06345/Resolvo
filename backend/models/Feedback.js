const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['Academic', 'Teacher', 'Infrastructure'],
        required: true
    },
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // For Academic
    subject: String,
    // For Teacher
    teacherName: String,
    teachingQuality: { type: Number, min: 1, max: 5 },
    communication: { type: Number, min: 1, max: 5 },
    punctuality: { type: Number, min: 1, max: 5 },
    // General
    rating: { type: Number, min: 1, max: 5 }, // Overall rating
    comments: String,
    infrastructureCategory: String // Fan, Projector, Cleanliness, etc.
}, { timestamps: true });

module.exports = mongoose.model('Feedback', FeedbackSchema);
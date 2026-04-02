const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    username: {
        type: String,
        required: true,
        unique: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ['student', 'faculty', 'hod', 'admin'],
        default: 'student',
    },
    department: {
        type: String,
    },
    section: {
        type: String,
    },
    batch: {
        type: String,
    },
    inviteCode: {
        type: String,
    },
    structuredId: {
        type: String,
    }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
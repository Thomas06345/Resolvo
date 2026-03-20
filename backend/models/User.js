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
        enum: ['Student', 'Faculty', 'Faculty Advisor', 'HoD', 'Admin'],
        default: 'Student',
    },
    department: {
        type: String,
        required: true,
    },
    class: {
        type: String,
        required: true,
    },
    batch: {
        type: String,
        required: true,
    },
    structuredId: {
        type: String,
        unique: true,
        sparse: true,
    }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
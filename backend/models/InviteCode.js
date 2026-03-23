const mongoose = require('mongoose');

const InviteCodeSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true
    },
    role: {
        type: String,
        enum: ['Faculty', 'HoD'],
        required: true
    },
    department: {
        type: String,
        required: true
    },
    section: {
        type: String // Optional, for Faculty
    },
    batch: {
        type: String // Optional, for Faculty
    },
    isUsed: {
        type: Boolean,
        default: false
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    expiresAt: {
        type: Date
    }
}, { timestamps: true });

module.exports = mongoose.model('InviteCode', InviteCodeSchema);

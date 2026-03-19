const mongoose = require('mongoose');

const IssueSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    status: {
        type: String,
        enum: ['Pending', 'Resolved', 'Escalated'],
        default: 'Pending',
    },
    currentLevel: {
        type: String,
        enum: ['Faculty Advisor', 'HoD', 'Admin'],
        default: 'Faculty Advisor',
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    history: [{
        action: String,
        actor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        timestamp: {
            type: Date,
            default: Date.now,
        }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Issue', IssueSchema);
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
    category: {
        type: String,
        enum: ['Academic', 'Infrastructure', 'Hostel', 'Library', 'Other'],
        required: true,
    },
    status: {
        type: String,
        enum: ['Pending', 'In Progress', 'Resolved', 'Forwarded', 'Escalated'],
        default: 'Pending',
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    votes: {
        type: Number,
        default: 0
    },
    upvotedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    imageUrl: {
        type: String // URL of the uploaded image (if any)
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
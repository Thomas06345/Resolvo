const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const cors = require('cors');

const User = require('./models/User');

const app = express();

// Connect Database
connectDB().then(async () => {
    try {
        // Drop the problematic unique index on structuredId if it exists
        const collections = await mongoose.connection.db.listCollections({ name: 'users' }).toArray();
        if (collections.length > 0) {
            await User.collection.dropIndex('structuredId_1');
            console.log('Successfully dropped structuredId index');
        }
    } catch (err) {
        // Ignore error if index doesn't exist
        if (err.code !== 27) {
            console.log('Index cleanup note:', err.message);
        }
    }
});

// Init Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Define Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/issues', require('./routes/issues'));
app.use('/api/users', require('./routes/user'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/admin', require('./routes/admin'));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Handle frontend routing (send all other requests to index.html)
app.get(/^(?!\/api).*/, (req, res) => {
        res.sendFile(path.resolve(__dirname, '../frontend', 'index.html'));
});

// Export for Vercel (optional compatibility)
module.exports = app;

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
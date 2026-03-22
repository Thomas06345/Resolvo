const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI;
        if (!uri) {
            console.error(
                'MONGO_URI is missing. Create backend/.env with MONGO_URI (see backend/.env.example).'
            );
            process.exit(1);
        }
        await mongoose.connect(uri);
        console.log('MongoDB Connected...');
    } catch (err) {
        console.error('Database connection failed:', err.message);
        console.error(
            'Check: (1) backend/.env and MONGO_URI, (2) Atlas Network Access allows your IP, (3) user/password in Atlas.'
        );
        process.exit(1);
    }
};

module.exports = connectDB;
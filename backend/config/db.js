const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected...');
    } catch (err) {
        console.error('!!!!!! DATABASE CONNECTION FAILED ON VERSEL !!!!!!');
        console.error(err.message);
        process.exit(1); // Exit process with failure
    }
};

module.exports = connectDB;
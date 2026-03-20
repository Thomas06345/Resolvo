const User = require('../models/User');

exports.updateProfile = async (req, res) => {
    const { name, username, department, class: userClass, batch } = req.body;

    try {
        let user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // Check if username is taken by another user
        if (username && username !== user.username) {
            const existingUser = await User.findOne({ username });
            if (existingUser) {
                return res.status(400).json({ msg: 'Username is already taken' });
            }
            user.username = username;
        }

        user.name = name || user.name;
        user.department = department || user.department;
        user.class = userClass || user.class;
        user.batch = batch || user.batch;

        await user.save();

        // Return updated user data (excluding password)
        const userResponse = {
            id: user.id,
            name: user.name,
            username: user.username,
            email: user.email,
            role: user.role,
            department: user.department,
            class: user.class,
            batch: user.batch
        };

        res.json({ msg: 'Profile updated successfully', user: userResponse });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
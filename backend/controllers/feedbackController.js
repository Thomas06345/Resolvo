const Feedback = require('../models/Feedback');

exports.submitFeedback = async (req, res) => {
    try {
        const { type, comments, rating, subject, teacherName, teachingQuality, communication, punctuality, infrastructureCategory } = req.body;
        
        const feedback = new Feedback({
            type,
            student: req.user.id,
            comments,
            rating,
            subject,
            teacherName,
            teachingQuality,
            communication,
            punctuality,
            infrastructureCategory
        });

        await feedback.save();
        res.json({ msg: 'Feedback submitted successfully', feedback });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

exports.getFeedbackSummary = async (req, res) => {
    try {
        const { type, subject, teacherName } = req.query;
        let query = { type };
        if (subject) query.subject = subject;
        if (teacherName) query.teacherName = teacherName;

        const results = await Feedback.find(query);
        const avgRating = results.length > 0 
            ? results.reduce((acc, curr) => acc + curr.rating, 0) / results.length 
            : 0;

        res.json({ count: results.length, averageRating: avgRating.toFixed(1) });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
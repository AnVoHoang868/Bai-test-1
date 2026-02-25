const express = require('express');
const router = express.Router();
const stats = {
    1: { activity_count: 42 },
    2: { activity_count: 31 },
    3: { activity_count: 17 },
};

router.get('/:userId', async (req, res) => {
    const userId = parseInt(req.params.userId, 10);
    const delay = Math.floor(Math.random() * 3000) + 2000;

    console.log(`[Mock External API] User ${userId} — responding in ${delay}ms`);

    await new Promise((resolve) => setTimeout(resolve, delay));

    const userStats = stats[userId] || { activity_count: 0 };
    res.json(userStats);
});

module.exports = router;

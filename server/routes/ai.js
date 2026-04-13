const express = require('express');
const router = express.Router();
const { chat, summarize, classify, modify, suggestions } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/chat', chat);
router.post('/summarize', summarize);
router.post('/classify', classify);
router.post('/modify', modify);
router.get('/suggestions', suggestions);

module.exports = router;

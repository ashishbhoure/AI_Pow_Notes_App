const express = require('express');
const router = express.Router();
const { getNotes, getNote, createNote, updateNote, deleteNote, getStats } = require('../controllers/noteController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getNotes)
  .post(createNote);

router.get('/stats', getStats);

router.route('/:id')
  .get(getNote)
  .put(updateNote)
  .delete(deleteNote);

module.exports = router;

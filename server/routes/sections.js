const express = require('express');
const router = express.Router();
const { getSections, createSection, updateSection, deleteSection, addSubsection, removeSubsection, addChildSubsection, removeChildSubsection } = require('../controllers/sectionController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getSections)
  .post(createSection);

router.route('/:id')
  .put(updateSection)
  .delete(deleteSection);

router.post('/:id/subsections', addSubsection);
router.delete('/:id/subsections/:subId', removeSubsection);
// Recursive child operations - path sent in body
router.post('/:id/children', addChildSubsection);
router.delete('/:id/children/:childId', removeChildSubsection);

module.exports = router;

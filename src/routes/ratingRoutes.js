const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getBookRatings,
  addRating,
  getMyRating,
  deleteRating,
  getPendingRatings,
  approveRating,
  rejectRating,
  getMyBooksRatings
} = require('../controllers/ratingController');
const { protect, authorize } = require('../middleware/auth');
const { addRatingValidation } = require('../validators/ratingValidator');

router.get('/', getBookRatings);
router.get('/my-rating', protect, getMyRating);
router.post('/', protect, addRatingValidation, addRating);
router.delete('/', protect, deleteRating);

const standaloneRouter = express.Router();

standaloneRouter.get('/pending', protect, authorize('author', 'admin'), getPendingRatings);
standaloneRouter.get('/my-books', protect, authorize('author', 'admin'), getMyBooksRatings);
standaloneRouter.put('/:id/approve', protect, authorize('author', 'admin'), approveRating);
standaloneRouter.put('/:id/reject', protect, authorize('author', 'admin'), rejectRating);

module.exports = router;
module.exports.standaloneRouter = standaloneRouter;


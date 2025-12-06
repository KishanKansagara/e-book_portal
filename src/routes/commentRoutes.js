const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  getBookComments,
  addComment,
  updateComment,
  deleteComment,
  getPendingComments,
  approveComment,
  rejectComment,
  getMyBooksComments
} = require('../controllers/commentController');
const { protect, authorize } = require('../middleware/auth');
const {
  addCommentValidation,
  updateCommentValidation,
  moderationValidation
} = require('../validators/commentValidator');

router.get('/', getBookComments);
router.post('/', protect, addCommentValidation, addComment);

const standaloneRouter = express.Router();

standaloneRouter.put('/:id', protect, updateCommentValidation, updateComment);
standaloneRouter.delete('/:id', protect, deleteComment);

standaloneRouter.get('/pending', protect, authorize('author', 'admin'), getPendingComments);
standaloneRouter.get('/my-books', protect, authorize('author', 'admin'), getMyBooksComments);
standaloneRouter.put('/:id/approve', protect, authorize('author', 'admin'), moderationValidation, approveComment);
standaloneRouter.put('/:id/reject', protect, authorize('author', 'admin'), moderationValidation, rejectComment);

module.exports = router;
module.exports.standaloneRouter = standaloneRouter;


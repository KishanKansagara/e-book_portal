const express = require('express');
const router = express.Router();
const {
  getBooks,
  getPopularBooks,
  getTopRatedBooks,
  getFeaturedBooks,
  getBook,
  getBookChapters,
  getChapter,
  getMyBooks,
  getMyBook,
  createBook,
  updateBook,
  publishBook,
  unpublishBook,
  deleteBook,
  addChapter,
  updateChapter,
  deleteChapter,
  reorderChapters
} = require('../controllers/bookController');
const { protect, authorize } = require('../middleware/auth');
const {
  createBookValidation,
  updateBookValidation,
  addChapterValidation,
  updateChapterValidation,
  reorderChaptersValidation
} = require('../validators/bookValidator');

const commentRoutes = require('./commentRoutes');
const ratingRoutes = require('./ratingRoutes');

router.get('/', getBooks);
router.get('/popular', getPopularBooks);
router.get('/top-rated', getTopRatedBooks);
router.get('/featured', getFeaturedBooks);

router.get('/my-books', protect, authorize('author', 'admin'), getMyBooks);
router.get('/my-books/:id', protect, authorize('author', 'admin'), getMyBook);

router.get('/:identifier', getBook);
router.get('/:id/chapters', getBookChapters);
router.get('/:bookId/chapters/:chapterId', getChapter);

router.post('/', protect, authorize('author', 'admin'), createBookValidation, createBook);
router.put('/:id', protect, authorize('author', 'admin'), updateBookValidation, updateBook);
router.put('/:id/publish', protect, authorize('author', 'admin'), publishBook);
router.put('/:id/unpublish', protect, authorize('author', 'admin'), unpublishBook);
router.delete('/:id', protect, authorize('author', 'admin'), deleteBook);

router.use('/:bookId/comments', commentRoutes);
router.use('/:bookId/ratings', ratingRoutes);

module.exports = router;


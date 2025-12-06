const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const categoryRoutes = require('./categoryRoutes');
const bookRoutes = require('./bookRoutes');
const { standaloneRouter: commentRoutes } = require('./commentRoutes');
const { standaloneRouter: ratingRoutes } = require('./ratingRoutes');

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/books', bookRoutes);
router.use('/comments', commentRoutes);
router.use('/ratings', ratingRoutes);

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'E-Book Portal API',
    version: '1.0.0',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Register a new user (reader or author)',
        'POST /api/auth/login': 'Login user',
        'GET /api/auth/me': 'Get current user profile',
        'PUT /api/auth/profile': 'Update user profile',
        'PUT /api/auth/password': 'Update password',
        'GET /api/auth/author/:id': 'Get author public profile'
      },
      categories: {
        'GET /api/categories': 'Get all categories',
        'GET /api/categories/:id': 'Get single category',
        'GET /api/categories/slug/:slug': 'Get category by slug',
        'GET /api/categories/:id/books': 'Get books in category',
        'POST /api/categories': 'Create category (admin)',
        'PUT /api/categories/:id': 'Update category (admin)',
        'DELETE /api/categories/:id': 'Delete category (admin)'
      },
      books: {
        'GET /api/books': 'Get all published books',
        'GET /api/books/popular': 'Get popular books',
        'GET /api/books/top-rated': 'Get top rated books',
        'GET /api/books/featured': 'Get featured books',
        'GET /api/books/:identifier': 'Get single book by ID or slug',
        'GET /api/books/:id/chapters': 'Get book chapters',
        'GET /api/books/:bookId/chapters/:chapterId': 'Get single chapter',
        'GET /api/books/my-books': 'Get author\'s books (author)',
        'POST /api/books': 'Create book (author)',
        'PUT /api/books/:id': 'Update book (author)',
        'PUT /api/books/:id/publish': 'Publish book (author)',
        'PUT /api/books/:id/unpublish': 'Unpublish book (author)',
        'DELETE /api/books/:id': 'Delete book (author)',
        
      },
      comments: {
        'GET /api/books/:bookId/comments': 'Get approved comments for a book',
        'POST /api/books/:bookId/comments': 'Add comment to book',
        'PUT /api/comments/:id': 'Update own comment',
        'DELETE /api/comments/:id': 'Delete own comment',
        'GET /api/comments/pending': 'Get pending comments (author)',
        'GET /api/comments/my-books': 'Get all comments on author\'s books',
        'PUT /api/comments/:id/approve': 'Approve comment (author)',
        'PUT /api/comments/:id/reject': 'Reject comment (author)'
      },
      ratings: {
        'GET /api/books/:bookId/ratings': 'Get approved ratings for a book',
        'GET /api/books/:bookId/ratings/my-rating': 'Get user\'s rating for book',
        'POST /api/books/:bookId/ratings': 'Add/update rating',
        'DELETE /api/books/:bookId/ratings': 'Delete own rating',
        'GET /api/ratings/pending': 'Get pending ratings (author)',
        'GET /api/ratings/my-books': 'Get all ratings on author\'s books',
        'PUT /api/ratings/:id/approve': 'Approve rating (author)',
        'PUT /api/ratings/:id/reject': 'Reject rating (author)'
      }
    }
  });
});

module.exports = router;


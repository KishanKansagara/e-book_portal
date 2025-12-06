const Rating = require('../models/Rating');
const Book = require('../models/Book');
const { asyncHandler, AppError } = require('../middleware/errorHandler');


const getBookRatings = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const book = await Book.findOne({
    _id: req.params.bookId,
    status: 'published',
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  const pageNum = parseInt(page, 10);
  const limitNum = Math.min(parseInt(limit, 10), 50);
  const skip = (pageNum - 1) * limitNum;

  const ratings = await Rating.find({
    book: book._id,
    status: 'approved'
  })
    .populate('user', 'name avatar')
    .sort('-createdAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Rating.countDocuments({
    book: book._id,
    status: 'approved'
  });

  const distribution = await Rating.aggregate([
    { $match: { book: book._id, status: 'approved' } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
    { $sort: { _id: -1 } }
  ]);

  const ratingDistribution = {
    5: 0, 4: 0, 3: 0, 2: 0, 1: 0
  };
  distribution.forEach(item => {
    ratingDistribution[item._id] = item.count;
  });

  res.status(200).json({
    success: true,
    count: ratings.length,
    averageRating: book.averageRating,
    totalRatings: book.totalRatings,
    distribution: ratingDistribution,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { ratings }
  });
});


const addRating = asyncHandler(async (req, res) => {
  const { rating, review } = req.body;

  const book = await Book.findOne({
    _id: req.params.bookId,
    status: 'published',
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (book.author.toString() === req.user._id.toString()) {
    throw new AppError('Authors cannot rate their own books', 400);
  }

  let existingRating = await Rating.findOne({
    book: book._id,
    user: req.user._id
  });

  if (existingRating) {
    existingRating.rating = rating;
    existingRating.review = review;
    existingRating.status = 'pending'; 
    existingRating.moderatedBy = undefined;
    existingRating.moderatedAt = undefined;
    await existingRating.save();
    await existingRating.populate('user', 'name avatar');

    return res.status(200).json({
      success: true,
      message: 'Rating updated successfully. It will be reflected after author approval.',
      data: { rating: existingRating }
    });
  }

  const newRating = await Rating.create({
    rating,
    review,
    book: book._id,
    user: req.user._id,
    status: 'pending'
  });

  await newRating.populate('user', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Rating submitted successfully. It will be reflected after author approval.',
    data: { rating: newRating }
  });
});


const getMyRating = asyncHandler(async (req, res) => {
  const rating = await Rating.findOne({
    book: req.params.bookId,
    user: req.user._id
  });

  res.status(200).json({
    success: true,
    data: { rating: rating || null }
  });
});

const deleteRating = asyncHandler(async (req, res) => {
  const rating = await Rating.findOneAndDelete({
    book: req.params.bookId,
    user: req.user._id
  });

  if (!rating) {
    throw new AppError('Rating not found', 404);
  }

  await Rating.calculateAverageRating(req.params.bookId);

  res.status(200).json({
    success: true,
    message: 'Rating deleted successfully',
    data: {}
  });
});


const getPendingRatings = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, bookId } = req.query;

  const authorBooks = await Book.find({
    author: req.user._id,
    isActive: true
  }).select('_id');

  const bookIds = authorBooks.map(book => book._id);

  const query = {
    book: { $in: bookIds },
    status: 'pending'
  };

  if (bookId && bookIds.some(id => id.toString() === bookId)) {
    query.book = bookId;
  }

  const pageNum = parseInt(page, 10);
  const limitNum = Math.min(parseInt(limit, 10), 50);
  const skip = (pageNum - 1) * limitNum;

  const ratings = await Rating.find(query)
    .populate('user', 'name avatar email')
    .populate('book', 'title slug')
    .sort('-createdAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Rating.countDocuments(query);

  res.status(200).json({
    success: true,
    count: ratings.length,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { ratings }
  });
});


const approveRating = asyncHandler(async (req, res) => {
  const rating = await Rating.findById(req.params.id).populate('book');

  if (!rating) {
    throw new AppError('Rating not found', 404);
  }

  if (rating.book.author.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to moderate this rating', 403);
  }

  rating.status = 'approved';
  rating.moderatedBy = req.user._id;
  rating.moderatedAt = Date.now();

  await rating.save();

  await Rating.calculateAverageRating(rating.book._id);

  await rating.populate('user', 'name avatar');

  res.status(200).json({
    success: true,
    message: 'Rating approved successfully',
    data: { rating }
  });
});


const rejectRating = asyncHandler(async (req, res) => {
  const rating = await Rating.findById(req.params.id).populate('book');

  if (!rating) {
    throw new AppError('Rating not found', 404);
  }

  if (rating.book.author.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to moderate this rating', 403);
  }

  rating.status = 'rejected';
  rating.moderatedBy = req.user._id;
  rating.moderatedAt = Date.now();

  await rating.save();

  res.status(200).json({
    success: true,
    message: 'Rating rejected',
    data: { rating }
  });
});


const getMyBooksRatings = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, bookId } = req.query;

  const authorBooks = await Book.find({
    author: req.user._id,
    isActive: true
  }).select('_id');

  const bookIds = authorBooks.map(book => book._id);

  const query = {
    book: { $in: bookIds }
  };

  if (status && ['pending', 'approved', 'rejected'].includes(status)) {
    query.status = status;
  }

  if (bookId && bookIds.some(id => id.toString() === bookId)) {
    query.book = bookId;
  }

  const pageNum = parseInt(page, 10);
  const limitNum = Math.min(parseInt(limit, 10), 50);
  const skip = (pageNum - 1) * limitNum;

  const ratings = await Rating.find(query)
    .populate('user', 'name avatar')
    .populate('book', 'title slug averageRating')
    .sort('-createdAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Rating.countDocuments(query);

  const statusCounts = await Rating.aggregate([
    { $match: { book: { $in: bookIds } } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0
  };
  statusCounts.forEach(item => {
    counts[item._id] = item.count;
  });

  res.status(200).json({
    success: true,
    count: ratings.length,
    statusCounts: counts,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { ratings }
  });
});

module.exports = {
  getBookRatings,
  addRating,
  getMyRating,
  deleteRating,
  getPendingRatings,
  approveRating,
  rejectRating,
  getMyBooksRatings
};


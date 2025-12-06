const Comment = require('../models/Comment');
const Book = require('../models/Book');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const getBookComments = asyncHandler(async (req, res) => {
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

  const comments = await Comment.find({
    book: book._id,
    status: 'approved',
    parentComment: null
  })
    .populate('user', 'name avatar')
    .populate({
      path: 'replies',
      match: { status: 'approved' },
      populate: { path: 'user', select: 'name avatar' }
    })
    .sort('-createdAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Comment.countDocuments({
    book: book._id,
    status: 'approved',
    parentComment: null
  });

  res.status(200).json({
    success: true,
    count: comments.length,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { comments }
  });
});


const addComment = asyncHandler(async (req, res) => {
  const { content, parentComment } = req.body;

  const book = await Book.findOne({
    _id: req.params.bookId,
    status: 'published',
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (parentComment) {
    const parent = await Comment.findOne({
      _id: parentComment,
      book: book._id,
      status: 'approved'
    });
    if (!parent) {
      throw new AppError('Parent comment not found', 404);
    }
  }

  const comment = await Comment.create({
    content,
    book: book._id,
    user: req.user._id,
    parentComment: parentComment || null,
    status: 'pending' 
  });

  await comment.populate('user', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Comment submitted successfully. It will be visible after author approval.',
    data: { comment }
  });
});

const updateComment = asyncHandler(async (req, res) => {
  let comment = await Comment.findOne({
    _id: req.params.id,
    user: req.user._id
  });

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  const { content } = req.body;

  comment.content = content;
  comment.isEdited = true;
  comment.editedAt = Date.now();
  comment.status = 'pending';
  comment.moderatedBy = undefined;
  comment.moderatedAt = undefined;

  await comment.save();
  await comment.populate('user', 'name avatar');

  res.status(200).json({
    success: true,
    message: 'Comment updated successfully. It will be visible after author approval.',
    data: { comment }
  });
});


const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findOne({
    _id: req.params.id,
    user: req.user._id
  });

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  await Comment.deleteMany({ parentComment: comment._id });
  await Comment.findByIdAndDelete(comment._id);

  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully',
    data: {}
  });
});


const getPendingComments = asyncHandler(async (req, res) => {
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

  const comments = await Comment.find(query)
    .populate('user', 'name avatar email')
    .populate('book', 'title slug')
    .populate('parentComment', 'content')
    .sort('-createdAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Comment.countDocuments(query);

  res.status(200).json({
    success: true,
    count: comments.length,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { comments }
  });
});


const approveComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id).populate('book');

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  if (comment.book.author.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to moderate this comment', 403);
  }

  comment.status = 'approved';
  comment.moderatedBy = req.user._id;
  comment.moderatedAt = Date.now();
  comment.moderationNote = req.body.note || '';

  await comment.save();
  await comment.populate('user', 'name avatar');

  res.status(200).json({
    success: true,
    message: 'Comment approved successfully',
    data: { comment }
  });
});

const rejectComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id).populate('book');

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  if (comment.book.author.toString() !== req.user._id.toString()) {
    throw new AppError('Not authorized to moderate this comment', 403);
  }

  comment.status = 'rejected';
  comment.moderatedBy = req.user._id;
  comment.moderatedAt = Date.now();
  comment.moderationNote = req.body.note || '';

  await comment.save();

  res.status(200).json({
    success: true,
    message: 'Comment rejected',
    data: { comment }
  });
});

const getMyBooksComments = asyncHandler(async (req, res) => {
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

  const comments = await Comment.find(query)
    .populate('user', 'name avatar')
    .populate('book', 'title slug')
    .sort('-createdAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Comment.countDocuments(query);

  const statusCounts = await Comment.aggregate([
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
    count: comments.length,
    statusCounts: counts,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { comments }
  });
});

module.exports = {
  getBookComments,
  addComment,
  updateComment,
  deleteComment,
  getPendingComments,
  approveComment,
  rejectComment,
  getMyBooksComments
};


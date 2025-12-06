const Book = require('../models/Book');
const Category = require('../models/Category');
const { asyncHandler, AppError } = require('../middleware/errorHandler');


const getBooks = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    sort = '-publishedAt',
    category,
    search,
    minRating,
    author,
    featured,
    language
  } = req.query;

  const query = {
    status: 'published',
    isActive: true
  };

  if (category) {
    const categoryDoc = await Category.findOne({
      $or: [{ _id: category }, { slug: category }]
    });
    if (categoryDoc) {
      query.category = categoryDoc._id;
    }
  }

  if (author) {
    query.author = author;
  }

  if (minRating) {
    query.averageRating = { $gte: parseFloat(minRating) };
  }

  if (featured === 'true') {
    query.isFeatured = true;
  }

  if (language) {
    query.language = language;
  }

  if (search) {
    query.$text = { $search: search };
  }

  const pageNum = parseInt(page, 10);
  const limitNum = Math.min(parseInt(limit, 10), 50);
  const skip = (pageNum - 1) * limitNum;

  let sortOrder = sort;
  if (sort === 'popular') {
    sortOrder = '-totalViews -averageRating';
  } else if (sort === 'rating') {
    sortOrder = '-averageRating -totalRatings';
  } else if (sort === 'newest') {
    sortOrder = '-publishedAt';
  }

  const books = await Book.find(query)
    .populate('author', 'name avatar')
    .populate('category', 'name slug')
    .select('title slug description coverImage averageRating totalRatings totalViews publishedAt tags language isFeatured')
    .sort(sortOrder)
    .skip(skip)
    .limit(limitNum);

  const total = await Book.countDocuments(query);

  res.status(200).json({
    success: true,
    count: books.length,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { books }
  });
});

const getPopularBooks = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10), 20);

  const books = await Book.find({
    status: 'published',
    isActive: true
  })
    .populate('author', 'name avatar')
    .populate('category', 'name slug')
    .select('title slug description coverImage averageRating totalViews publishedAt')
    .sort('-totalViews -averageRating')
    .limit(limitNum);

  res.status(200).json({
    success: true,
    count: books.length,
    data: { books }
  });
});


const getTopRatedBooks = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10), 20);

  const books = await Book.find({
    status: 'published',
    isActive: true,
    totalRatings: { $gte: 1 }
  })
    .populate('author', 'name avatar')
    .populate('category', 'name slug')
    .select('title slug description coverImage averageRating totalRatings publishedAt')
    .sort('-averageRating -totalRatings')
    .limit(limitNum);

  res.status(200).json({
    success: true,
    count: books.length,
    data: { books }
  });
});


const getFeaturedBooks = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const limitNum = Math.min(parseInt(limit, 10), 20);

  const books = await Book.find({
    status: 'published',
    isActive: true,
    isFeatured: true
  })
    .populate('author', 'name avatar')
    .populate('category', 'name slug')
    .select('title slug description coverImage averageRating totalViews publishedAt')
    .sort('-publishedAt')
    .limit(limitNum);

  res.status(200).json({
    success: true,
    count: books.length,
    data: { books }
  });
});


const getBook = asyncHandler(async (req, res) => {
  const { identifier } = req.params;

  let book;
  if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
    book = await Book.findOne({
      _id: identifier,
      status: 'published',
      isActive: true
    });
  }

  if (!book) {
    book = await Book.findOne({
      slug: identifier,
      status: 'published',
      isActive: true
    });
  }

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  await book.populate('author', 'name avatar bio');
  await book.populate('category', 'name slug');

  book.totalViews += 1;
  await book.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    data: { book }
  });
});


const getBookChapters = asyncHandler(async (req, res) => {
  const book = await Book.findOne({
    _id: req.params.id,
    status: 'published',
    isActive: true
  }).select('title chapters');

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  const publishedChapters = book.chapters
    .filter(ch => ch.isPublished)
    .sort((a, b) => a.order - b.order);

  res.status(200).json({
    success: true,
    count: publishedChapters.length,
    data: {
      bookTitle: book.title,
      chapters: publishedChapters
    }
  });
});


const getChapter = asyncHandler(async (req, res) => {
  const book = await Book.findOne({
    _id: req.params.bookId,
    status: 'published',
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  const chapter = book.chapters.id(req.params.chapterId);

  if (!chapter || !chapter.isPublished) {
    throw new AppError('Chapter not found', 404);
  }

  const publishedChapters = book.chapters
    .filter(ch => ch.isPublished)
    .sort((a, b) => a.order - b.order);

  const currentIndex = publishedChapters.findIndex(
    ch => ch._id.toString() === chapter._id.toString()
  );

  const prevChapter = currentIndex > 0 ? publishedChapters[currentIndex - 1] : null;
  const nextChapter = currentIndex < publishedChapters.length - 1 
    ? publishedChapters[currentIndex + 1] 
    : null;

  book.totalReads += 1;
  await book.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    data: {
      bookTitle: book.title,
      bookId: book._id,
      chapter,
      navigation: {
        prev: prevChapter ? { id: prevChapter._id, title: prevChapter.title } : null,
        next: nextChapter ? { id: nextChapter._id, title: nextChapter.title } : null
      }
    }
  });
});


const getMyBooks = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;

  const query = {
    author: req.user._id,
    isActive: true
  };

  if (status) {
    query.status = status;
  }

  const pageNum = parseInt(page, 10);
  const limitNum = Math.min(parseInt(limit, 10), 50);
  const skip = (pageNum - 1) * limitNum;

  const books = await Book.find(query)
    .populate('category', 'name slug')
    .select('title slug description coverImage status averageRating totalViews createdAt updatedAt')
    .sort('-updatedAt')
    .skip(skip)
    .limit(limitNum);

  const total = await Book.countDocuments(query);

  res.status(200).json({
    success: true,
    count: books.length,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { books }
  });
});

const getMyBook = asyncHandler(async (req, res) => {
  const book = await Book.findOne({
    _id: req.params.id,
    author: req.user._id,
    isActive: true
  })
    .populate('category', 'name slug');

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { book }
  });
});

const createBook = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    synopsis,
    coverImage,
    category,
    tags,
    language,
    status = 'draft'
  } = req.body;

  const categoryDoc = await Category.findById(category);
  if (!categoryDoc) {
    throw new AppError('Category not found', 404);
  }

  const book = await Book.create({
    title,
    description,
    synopsis,
    coverImage,
    category,
    tags,
    language,
    status: status === 'published' ? 'published' : 'draft',
    author: req.user._id
  });

  await book.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Book created successfully',
    data: { book }
  });
});


const updateBook = asyncHandler(async (req, res) => {
  let book = await Book.findOne({
    _id: req.params.id,
    author: req.user._id,
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  const {
    title,
    description,
    synopsis,
    coverImage,
    category,
    tags,
    language,
    isFeatured
  } = req.body;

  // If category is being updated, verify it exists
  if (category) {
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      throw new AppError('Category not found', 404);
    }
  }

  book = await Book.findByIdAndUpdate(
    req.params.id,
    {
      title,
      description,
      synopsis,
      coverImage,
      category,
      tags,
      language,
      isFeatured
    },
    { new: true, runValidators: true }
  ).populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Book updated successfully',
    data: { book }
  });
});

const publishBook = asyncHandler(async (req, res) => {
  let book = await Book.findOne({
    _id: req.params.id,
    author: req.user._id,
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (book.status === 'published') {
    throw new AppError('Book is already published', 400);
  }

  // Ensure book has at least one published chapter
  const publishedChapters = book.chapters.filter(ch => ch.isPublished);
  if (publishedChapters.length === 0) {
    throw new AppError('Book must have at least one published chapter before publishing', 400);
  }

  book.status = 'published';
  book.publishedAt = Date.now();
  await book.save();

  await book.populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Book published successfully',
    data: { book }
  });
});


const unpublishBook = asyncHandler(async (req, res) => {
  let book = await Book.findOne({
    _id: req.params.id,
    author: req.user._id,
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (book.status === 'draft') {
    throw new AppError('Book is already a draft', 400);
  }

  book.status = 'draft';
  await book.save();

  await book.populate('category', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Book unpublished successfully',
    data: { book }
  });
});

const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findOne({
    _id: req.params.id,
    author: req.user._id,
    isActive: true
  });

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  book.isActive = false;
  book.status = 'archived';
  await book.save();

  res.status(200).json({
    success: true,
    message: 'Book deleted successfully',
    data: {}
  });
});

module.exports = {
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
};


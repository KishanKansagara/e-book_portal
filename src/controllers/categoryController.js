const Category = require('../models/Category');
const Book = require('../models/Book');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const getCategories = asyncHandler(async (req, res) => {
  const { includeBookCount } = req.query;

  let query = Category.find({ isActive: true });

  const categories = await query.sort('name');

  let categoriesWithCount = categories;
  if (includeBookCount === 'true') {
    categoriesWithCount = await Promise.all(
      categories.map(async (category) => {
        const bookCount = await Book.countDocuments({
          category: category._id,
          status: 'published',
          isActive: true
        });
        return {
          ...category.toObject(),
          bookCount
        };
      })
    );
  }

  res.status(200).json({
    success: true,
    count: categoriesWithCount.length,
    data: { categories: categoriesWithCount }
  });
});


const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    _id: req.params.id,
    isActive: true
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const bookCount = await Book.countDocuments({
    category: category._id,
    status: 'published',
    isActive: true
  });

  res.status(200).json({
    success: true,
    data: {
      category: {
        ...category.toObject(),
        bookCount
      }
    }
  });
});


const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    slug: req.params.slug,
    isActive: true
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const bookCount = await Book.countDocuments({
    category: category._id,
    status: 'published',
    isActive: true
  });

  res.status(200).json({
    success: true,
    data: {
      category: {
        ...category.toObject(),
        bookCount
      }
    }
  });
});


const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon } = req.body;

  const existingCategory = await Category.findOne({ name });
  if (existingCategory) {
    throw new AppError('Category with this name already exists', 400);
  }

  const category = await Category.create({
    name,
    description,
    icon,
    createdBy: req.user._id
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: { category }
  });
});


const updateCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, isActive } = req.body;

  let category = await Category.findById(req.params.id);

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  if (name && name !== category.name) {
    const existingCategory = await Category.findOne({ name });
    if (existingCategory) {
      throw new AppError('Category with this name already exists', 400);
    }
  }

  category = await Category.findByIdAndUpdate(
    req.params.id,
    { name, description, icon, isActive },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    data: { category }
  });
});


const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const bookCount = await Book.countDocuments({ category: category._id });
  if (bookCount > 0) {
    throw new AppError(
      `Cannot delete category. ${bookCount} book(s) are associated with this category. Please reassign them first.`,
      400
    );
  }

  await Category.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully',
    data: {}
  });
});


const getBooksByCategory = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, sort = '-publishedAt' } = req.query;

  const category = await Category.findOne({
    _id: req.params.id,
    isActive: true
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const pageNum = parseInt(page, 10);
  const limitNum = Math.min(parseInt(limit, 10), 50);
  const skip = (pageNum - 1) * limitNum;

  const books = await Book.find({
    category: category._id,
    status: 'published',
    isActive: true
  })
    .populate('author', 'name avatar')
    .select('title slug description coverImage averageRating totalViews publishedAt')
    .sort(sort)
    .skip(skip)
    .limit(limitNum);

  const total = await Book.countDocuments({
    category: category._id,
    status: 'published',
    isActive: true
  });

  res.status(200).json({
    success: true,
    count: books.length,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum)
    },
    data: { category, books }
  });
});

module.exports = {
  getCategories,
  getCategory,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
  getBooksByCategory
};


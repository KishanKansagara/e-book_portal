const { body, param, validationResult } = require('express-validator');
const mongoose = require('mongoose');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

const isValidObjectId = (value) => {
  return mongoose.Types.ObjectId.isValid(value);
};

const createBookValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('synopsis')
    .optional()
    .isLength({ max: 5000 })
    .withMessage('Synopsis cannot be more than 5000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .custom(isValidObjectId)
    .withMessage('Invalid category ID'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('language')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Language cannot be more than 50 characters'),
  body('status')
    .optional()
    .isIn(['draft', 'published'])
    .withMessage('Status must be either draft or published'),
  validate
];

const updateBookValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('synopsis')
    .optional()
    .isLength({ max: 5000 })
    .withMessage('Synopsis cannot be more than 5000 characters'),
  body('category')
    .optional()
    .custom(isValidObjectId)
    .withMessage('Invalid category ID'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  validate
];

const addChapterValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Chapter title is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Chapter title must be between 1 and 200 characters'),
  body('content')
    .notEmpty()
    .withMessage('Chapter content is required'),
  body('isPublished')
    .optional()
    .isBoolean()
    .withMessage('isPublished must be a boolean'),
  validate
];

const updateChapterValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Chapter title must be between 1 and 200 characters'),
  body('content')
    .optional()
    .notEmpty()
    .withMessage('Chapter content cannot be empty'),
  body('order')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Order must be a positive integer'),
  body('isPublished')
    .optional()
    .isBoolean()
    .withMessage('isPublished must be a boolean'),
  validate
];

const reorderChaptersValidation = [
  body('chapterOrder')
    .isArray({ min: 1 })
    .withMessage('chapterOrder must be a non-empty array')
    .custom((value) => {
      return value.every(id => isValidObjectId(id));
    })
    .withMessage('All chapter IDs must be valid'),
  validate
];

const objectIdValidation = [
  param('id')
    .custom(isValidObjectId)
    .withMessage('Invalid ID format'),
  validate
];

module.exports = {
  createBookValidation,
  updateBookValidation,
  addChapterValidation,
  updateChapterValidation,
  reorderChaptersValidation,
  objectIdValidation
};


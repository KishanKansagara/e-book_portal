const { body, validationResult } = require('express-validator');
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

const addCommentValidation = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters'),
  body('parentComment')
    .optional()
    .custom(isValidObjectId)
    .withMessage('Invalid parent comment ID'),
  validate
];

const updateCommentValidation = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment must be between 1 and 1000 characters'),
  validate
];

const moderationValidation = [
  body('note')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Moderation note cannot be more than 500 characters'),
  validate
];

module.exports = {
  addCommentValidation,
  updateCommentValidation,
  moderationValidation
};


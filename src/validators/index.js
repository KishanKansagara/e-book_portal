const authValidator = require('./authValidator');
const bookValidator = require('./bookValidator');
const categoryValidator = require('./categoryValidator');
const commentValidator = require('./commentValidator');
const ratingValidator = require('./ratingValidator');

module.exports = {
  ...authValidator,
  ...bookValidator,
  ...categoryValidator,
  ...commentValidator,
  ...ratingValidator
};


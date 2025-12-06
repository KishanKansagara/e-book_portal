const mongoose = require('mongoose');
const Book = require('./Book');

const ratingSchema = new mongoose.Schema({
  rating: {
    type: Number,
    required: [true, 'Please provide a rating'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: [true, 'Rating must belong to a book']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Rating must belong to a user']
  },
  review: {
    type: String,
    maxlength: [500, 'Review cannot be more than 500 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  moderatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  moderatedAt: {
    type: Date
  }
}, {
  timestamps: true
});

ratingSchema.index({ book: 1, user: 1 }, { unique: true });

ratingSchema.statics.calculateAverageRating = async function(bookId) {
  const result = await this.aggregate([
    {
      $match: { 
        book: bookId,
        status: 'approved'
      }
    },
    {
      $group: {
        _id: '$book',
        averageRating: { $avg: '$rating' },
        totalRatings: { $sum: 1 }
      }
    }
  ]);

  try {
    if (result.length > 0) {
      await Book.findByIdAndUpdate(bookId, {
        averageRating: Math.round(result[0].averageRating * 10) / 10,
        totalRatings: result[0].totalRatings
      });
    } else {
      await Book.findByIdAndUpdate(bookId, {
        averageRating: 0,
        totalRatings: 0
      });
    }
  } catch (error) {
    console.error('Error updating book rating:', error);
  }
};

ratingSchema.post('save', async function() {
  if (this.status === 'approved') {
    await this.constructor.calculateAverageRating(this.book);
  }
});

ratingSchema.post('findOneAndUpdate', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.book);
  }
});

ratingSchema.post('findOneAndDelete', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.book);
  }
});

module.exports = mongoose.model('Rating', ratingSchema);


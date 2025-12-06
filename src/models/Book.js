const mongoose = require('mongoose');
const slugify = require('slugify');

const chapterSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Chapter title is required'],
    trim: true
  },
  content: {
    type: String,
    required: [true, 'Chapter content is required']
  },
  order: {
    type: Number,
    required: true
  },
  isPublished: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a book title'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  slug: {
    type: String,
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a book description'],
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  synopsis: {
    type: String,
    maxlength: [5000, 'Synopsis cannot be more than 5000 characters']
  },
  coverImage: {
    type: String,
    default: 'default-book-cover.png'
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Book must have an author']
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Book must belong to a category']
  },
  tags: [{
    type: String,
    trim: true
  }],
  chapters: [chapterSchema],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  publishedAt: {
    type: Date
  },
  averageRating: {
    type: Number,
    min: [0, 'Rating must be at least 0'],
    max: [5, 'Rating cannot be more than 5'],
    default: 0
  },
  totalRatings: {
    type: Number,
    default: 0
  },
  totalViews: {
    type: Number,
    default: 0
  },
  totalReads: {
    type: Number,
    default: 0
  },
  language: {
    type: String,
    default: 'English'
  },
  pageCount: {
    type: Number,
    default: 0
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

bookSchema.virtual('comments', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'book',
  justOne: false
});

bookSchema.virtual('ratings', {
  ref: 'Rating',
  localField: '_id',
  foreignField: 'book',
  justOne: false
});

bookSchema.pre('save', function(next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true }) + '-' + Date.now();
  }
  next();
});

bookSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = Date.now();
  }
  next();
});

bookSchema.index({ title: 'text', description: 'text', tags: 'text' });

bookSchema.index({ averageRating: -1, totalViews: -1, publishedAt: -1 });
bookSchema.index({ category: 1, status: 1 });
bookSchema.index({ author: 1, status: 1 });

module.exports = mongoose.model('Book', bookSchema);


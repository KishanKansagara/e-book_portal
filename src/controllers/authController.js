const User = require('../models/User');
const { generateToken } = require('../config/jwt');
const { asyncHandler, AppError } = require('../middleware/errorHandler');


const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, bio } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('User with this email already exists', 400);
  }

  const allowedRoles = ['reader', 'author'];
  const userRole = allowedRoles.includes(role) ? role : 'reader';

  const user = await User.create({
    name,
    email,
    password,
    role: userRole,
    bio
  });

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatar: user.avatar
      },
      token
    }
  });
});


const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Please provide email and password', 400);
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid credentials', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid credentials', 401);
  }

  const token = generateToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatar: user.avatar
      },
      token
    }
  });
});


const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'books',
    select: 'title slug status averageRating totalViews publishedAt',
    match: { isActive: true }
  });

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatar: user.avatar,
        books: user.books,
        createdAt: user.createdAt
      }
    }
  });
});


const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, avatar } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, bio, avatar },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatar: user.avatar
      }
    }
  });
});


const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError('Please provide current and new password', 400);
  }

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 401);
  }

  user.password = newPassword;
  await user.save();

  const token = generateToken(user._id, user.role);

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: { token }
  });
});

const getAuthorProfile = asyncHandler(async (req, res) => {
  const author = await User.findOne({
    _id: req.params.id,
    role: 'author',
    isActive: true
  }).populate({
    path: 'books',
    select: 'title slug description coverImage averageRating totalViews publishedAt category',
    match: { status: 'published', isActive: true },
    populate: { path: 'category', select: 'name slug' }
  });

  if (!author) {
    throw new AppError('Author not found', 404);
  }

  res.status(200).json({
    success: true,
    data: {
      author: {
        id: author._id,
        name: author.name,
        bio: author.bio,
        avatar: author.avatar,
        books: author.books,
        createdAt: author.createdAt
      }
    }
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  updatePassword,
  getAuthorProfile
};


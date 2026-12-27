const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const generateToken = require('../utils/generateToken');
const { sanitizeText, sanitizeUrl } = require('../utils/sanitize');
const { isValidEmail, isValidUsername, isValidPassword } = require('../utils/validators');

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const name = sanitizeText(req.body.name, 60);
    const username = sanitizeText(req.body.username, 24).toLowerCase();
    const email = sanitizeText(req.body.email, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const rawPicture = typeof req.body.profilePicture === 'string' ? req.body.profilePicture : '';

    if (!name || name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name is required (at least 2 characters).',
      });
    }

    if (!isValidUsername(username)) {
      return res.status(400).json({
        success: false,
        message: 'Username must be 3–24 characters using only letters, numbers, and underscores.',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 6 and 128 characters.',
      });
    }

    const profilePicture = sanitizeUrl(rawPicture);
    if (profilePicture === null) {
      return res.status(400).json({
        success: false,
        message: 'Profile picture must be a valid http:// or https:// image URL.',
      });
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: 'This username is already taken. Please choose another.',
      });
    }

    const user = await User.create({
      name,
      username,
      email,
      password,
      profilePicture,
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: {
        ...user.toSafeObject(),
        postsCount: 0,
        unreadNotifications: 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const identifier = sanitizeText(req.body.email || req.body.identifier || req.body.username, 120).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your email (or username) and password.',
      });
    }

    const query = identifier.includes('@') ? { email: identifier } : { username: identifier };
    const user = await User.findOne(query).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your email and password.',
      });
    }

    const token = generateToken(user._id);
    const [postsCount, unreadNotifications] = await Promise.all([
      Post.countDocuments({ author: user._id }),
      Notification.countDocuments({ recipient: user._id, isRead: false }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: {
        ...user.toSafeObject(),
        postsCount,
        unreadNotifications,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get currently authenticated user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const [postsCount, unreadNotifications] = await Promise.all([
      Post.countDocuments({ author: req.user._id }),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.status(200).json({
      success: true,
      user: {
        ...req.user.toSafeObject(),
        postsCount,
        unreadNotifications,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Change password for authenticated user
 * @route   PUT /api/auth/password
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Both current password and new password are required.',
      });
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be between 6 and 128 characters.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getMe,
  changePassword,
};

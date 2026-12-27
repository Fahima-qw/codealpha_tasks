const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { sanitizeText, sanitizeUrl, escapeRegex } = require('../utils/sanitize');
const { isValidObjectId, isValidUsername } = require('../utils/validators');

const formatPublicUser = (user, currentUser = null) => {
  const followerIds = (user.followers || []).map((id) => String(id));
  const followingIds = (user.following || []).map((id) => String(id));
  const currentId = currentUser ? String(currentUser._id) : null;

  return {
    _id: user._id,
    name: user.name,
    username: user.username,
    bio: user.bio || '',
    profilePicture: user.profilePicture || '',
    followersCount: followerIds.length,
    followingCount: followingIds.length,
    isFollowing: currentId ? followerIds.includes(currentId) : false,
    isOwnProfile: currentId ? String(user._id) === currentId : false,
    createdAt: user.createdAt,
  };
};

/**
 * @desc    Search users by username or full name
 * @route   GET /api/users/search?q=...
 * @access  Public (optionalAuth enriches isFollowing)
 */
const searchUsers = async (req, res, next) => {
  try {
    const rawQuery = sanitizeText(req.query.q || '', 50);
    if (!rawQuery) {
      const users = await User.find()
        .select('name username bio profilePicture followers following createdAt')
        .sort({ createdAt: -1 })
        .limit(20);

      return res.status(200).json({
        success: true,
        users: users.map((u) => formatPublicUser(u, req.user)),
      });
    }

    const pattern = new RegExp(escapeRegex(rawQuery), 'i');
    const users = await User.find({
      $or: [{ username: pattern }, { name: pattern }],
    })
      .select('name username bio profilePicture followers following createdAt')
      .limit(25);

    res.status(200).json({
      success: true,
      users: users.map((u) => formatPublicUser(u, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get suggested users to follow
 * @route   GET /api/users/suggestions
 * @access  Private (optionalAuth fallback returns popular profiles)
 */
const getSuggestedUsers = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 15);
    const filter = {};

    if (req.user) {
      const excludeIds = [req.user._id, ...(req.user.following || [])];
      filter._id = { $nin: excludeIds };
    }

    const users = await User.find(filter)
      .select('name username bio profilePicture followers following createdAt')
      .lean();

    users.sort((a, b) => (b.followers?.length || 0) - (a.followers?.length || 0));

    res.status(200).json({
      success: true,
      users: users.slice(0, limit).map((u) => formatPublicUser(u, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get user profile by ObjectId or username
 * @route   GET /api/users/:id
 * @access  Public (optionalAuth enriches isFollowing & email for owner)
 */
const getUserProfile = async (req, res, next) => {
  try {
    const identifier = sanitizeText(req.params.id, 60);
    let user = null;

    if (isValidObjectId(identifier)) {
      user = await User.findById(identifier).select('-password');
    } else {
      user = await User.findOne({ username: identifier.toLowerCase() }).select('-password');
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    const postsCount = await Post.countDocuments({ author: user._id });
    const profile = formatPublicUser(user, req.user);
    profile.postsCount = postsCount;

    if (profile.isOwnProfile) {
      profile.email = user.email;
    }

    res.status(200).json({
      success: true,
      user: profile,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update authenticated user's profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (req.body.name !== undefined) {
      const name = sanitizeText(req.body.name, 60);
      if (!name || name.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Full name must be at least 2 characters.',
        });
      }
      user.name = name;
    }

    if (req.body.username !== undefined) {
      const username = sanitizeText(req.body.username, 24).toLowerCase();
      if (!isValidUsername(username)) {
        return res.status(400).json({
          success: false,
          message: 'Username must be 3–24 characters using only letters, numbers, and underscores.',
        });
      }

      if (username !== user.username) {
        const existing = await User.findOne({ username, _id: { $ne: user._id } });
        if (existing) {
          return res.status(409).json({
            success: false,
            message: 'This username is already taken.',
          });
        }
        user.username = username;
      }
    }

    if (req.body.bio !== undefined) {
      user.bio = sanitizeText(req.body.bio, 240);
    }

    if (req.body.profilePicture !== undefined) {
      const sanitizedPic = sanitizeUrl(req.body.profilePicture);
      if (sanitizedPic === null) {
        return res.status(400).json({
          success: false,
          message: 'Profile picture must be a valid http:// or https:// image URL.',
        });
      }
      user.profilePicture = sanitizedPic;
    }

    await user.save();
    const postsCount = await Post.countDocuments({ author: user._id });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        ...user.toSafeObject(),
        postsCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Follow a user
 * @route   POST /api/users/:id/follow
 * @access  Private
 */
const followUser = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const currentId = String(req.user._id);

    if (String(targetId) === currentId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself.',
      });
    }

    const targetUser = await User.findById(targetId).select('followers following name username');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const alreadyFollowing = targetUser.followers.some((id) => String(id) === currentId);
    if (alreadyFollowing) {
      return res.status(200).json({
        success: true,
        message: `You are already following @${targetUser.username}.`,
        isFollowing: true,
        followersCount: targetUser.followers.length,
        followingCount: req.user.following.length,
      });
    }

    const [updatedTarget, updatedCurrent] = await Promise.all([
      User.findByIdAndUpdate(
        targetId,
        { $addToSet: { followers: req.user._id } },
        { new: true }
      ).select('followers username'),
      User.findByIdAndUpdate(
        req.user._id,
        { $addToSet: { following: targetId } },
        { new: true }
      ).select('following'),
    ]);

    // Avoid duplicate unread follow notification spam
    const existingNotif = await Notification.findOne({
      recipient: targetId,
      sender: req.user._id,
      type: 'follow',
    });

    if (!existingNotif) {
      await Notification.create({
        recipient: targetId,
        sender: req.user._id,
        type: 'follow',
      });
    }

    res.status(200).json({
      success: true,
      message: `Now following @${updatedTarget.username}.`,
      isFollowing: true,
      followersCount: updatedTarget.followers.length,
      followingCount: updatedCurrent.following.length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Unfollow a user
 * @route   DELETE /api/users/:id/follow
 * @access  Private
 */
const unfollowUser = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const currentId = String(req.user._id);

    if (String(targetId) === currentId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot unfollow yourself.',
      });
    }

    const targetUser = await User.findById(targetId).select('username');
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const [updatedTarget, updatedCurrent] = await Promise.all([
      User.findByIdAndUpdate(
        targetId,
        { $pull: { followers: req.user._id } },
        { new: true }
      ).select('followers username'),
      User.findByIdAndUpdate(
        req.user._id,
        { $pull: { following: targetId } },
        { new: true }
      ).select('following'),
    ]);

    res.status(200).json({
      success: true,
      message: `Unfollowed @${updatedTarget.username}.`,
      isFollowing: false,
      followersCount: updatedTarget.followers.length,
      followingCount: updatedCurrent.following.length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get user's followers list
 * @route   GET /api/users/:id/followers
 * @access  Public
 */
const getFollowers = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'name username bio profilePicture followers following createdAt')
      .select('followers');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({
      success: true,
      users: user.followers.map((u) => formatPublicUser(u, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get user's following list
 * @route   GET /api/users/:id/following
 * @access  Public
 */
const getFollowing = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('following', 'name username bio profilePicture followers following createdAt')
      .select('following');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({
      success: true,
      users: user.following.map((u) => formatPublicUser(u, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  searchUsers,
  getSuggestedUsers,
  getUserProfile,
  updateProfile,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
};

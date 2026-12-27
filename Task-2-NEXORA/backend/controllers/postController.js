const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { sanitizeText, sanitizeUrl, escapeRegex } = require('../utils/sanitize');
const { isValidObjectId, extractHashtags } = require('../utils/validators');

const formatPost = (post, currentUser = null) => {
  const currentId = currentUser ? String(currentUser._id) : null;
  const savedIds = currentUser ? (currentUser.savedPosts || []).map((id) => String(id)) : [];
  const likesArr = (post.likes || []).map((id) => String(id));
  const commentsArr = post.comments || [];

  const authorObj =
    post.author && typeof post.author === 'object' && post.author._id
      ? {
          _id: post.author._id,
          name: post.author.name,
          username: post.author.username,
          profilePicture: post.author.profilePicture || '',
        }
      : { _id: post.author, name: 'Unknown User', username: 'unknown', profilePicture: '' };

  return {
    _id: post._id,
    author: authorObj,
    content: post.content,
    image: post.image || '',
    likesCount: likesArr.length,
    commentsCount: commentsArr.length,
    isLiked: currentId ? likesArr.includes(currentId) : false,
    isSaved: currentId ? savedIds.includes(String(post._id)) : false,
    isOwner: currentId ? String(authorObj._id) === currentId : false,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
};

/**
 * @desc    Get feed posts with filtering, search, sorting, and pagination
 * @route   GET /api/posts
 * @access  Public (optionalAuth enriches isLiked, isSaved, isOwner, following feed)
 */
const getPosts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 15, 1), 50);
    const skip = (page - 1) * limit;
    const feed = req.query.feed || 'all';
    const sort = req.query.sort || 'recent';
    const authorParam = sanitizeText(req.query.author || '', 60);
    const searchParam = sanitizeText(req.query.search || '', 80);
    const tagParam = sanitizeText(req.query.tag || '', 40).replace(/^#/, '');

    const filter = {};

    if (authorParam) {
      if (isValidObjectId(authorParam)) {
        filter.author = authorParam;
      } else {
        const authorUser = await User.findOne({ username: authorParam.toLowerCase() }).select('_id');
        if (!authorUser) {
          return res.status(200).json({
            success: true,
            posts: [],
            pagination: { page, limit, total: 0, pages: 0, hasMore: false },
          });
        }
        filter.author = authorUser._id;
      }
    } else if (feed === 'following' && req.user) {
      const followingIds = [req.user._id, ...(req.user.following || [])];
      filter.author = { $in: followingIds };
    }

    if (searchParam) {
      filter.content = { $regex: escapeRegex(searchParam), $options: 'i' };
    }

    if (tagParam) {
      const tagRegex = new RegExp(`#${escapeRegex(tagParam)}(?![a-zA-Z0-9_])`, 'i');
      filter.content = filter.content
        ? { $and: [{ content: filter.content }, { content: tagRegex }] }
        : tagRegex;
      if (filter.content.$and) {
        const conditions = filter.content.$and;
        delete filter.content;
        filter.$and = conditions;
      }
    }

    let posts = [];
    let total = 0;

    if (sort === 'popular') {
      const allPosts = await Post.find(filter)
        .populate('author', 'name username profilePicture')
        .lean();

      allPosts.sort((a, b) => {
        const scoreA = (a.likes?.length || 0) * 2 + (a.comments?.length || 0) * 3;
        const scoreB = (b.likes?.length || 0) * 2 + (b.comments?.length || 0) * 3;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      total = allPosts.length;
      posts = allPosts.slice(skip, skip + limit);
    } else {
      [posts, total] = await Promise.all([
        Post.find(filter)
          .populate('author', 'name username profilePicture')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Post.countDocuments(filter),
      ]);
    }

    const pages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      posts: posts.map((p) => formatPost(p, req.user)),
      pagination: {
        page,
        limit,
        total,
        pages,
        hasMore: page < pages,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get trending hashtags and popular posts from real DB data
 * @route   GET /api/posts/trending
 * @access  Public
 */
const getTrending = async (req, res, next) => {
  try {
    const recentPosts = await Post.find()
      .populate('author', 'name username profilePicture')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    // Tally real hashtags from posts
    const tagCounts = new Map();
    for (const post of recentPosts) {
      const tags = extractHashtags(post.content);
      for (const tag of tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }

    const topics = Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Compute popular posts by engagement
    const popularPosts = [...recentPosts]
      .sort((a, b) => {
        const scoreA = (a.likes?.length || 0) * 2 + (a.comments?.length || 0) * 3;
        const scoreB = (b.likes?.length || 0) * 2 + (b.comments?.length || 0) * 3;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.createdAt) - new Date(a.createdAt);
      })
      .slice(0, 4)
      .map((p) => formatPost(p, req.user));

    res.status(200).json({
      success: true,
      topics,
      popularPosts,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get authenticated user's saved posts
 * @route   GET /api/posts/saved
 * @access  Private
 */
const getSavedPosts = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('savedPosts');
    const savedIds = user?.savedPosts || [];

    if (!savedIds.length) {
      return res.status(200).json({
        success: true,
        posts: [],
      });
    }

    const posts = await Post.find({ _id: { $in: savedIds } })
      .populate('author', 'name username profilePicture')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      posts: posts.map((p) => formatPost(p, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single post by ID
 * @route   GET /api/posts/:id
 * @access  Public
 */
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'name username profilePicture')
      .lean();

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    res.status(200).json({
      success: true,
      post: formatPost(post, req.user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Create a new post
 * @route   POST /api/posts
 * @access  Private
 */
const createPost = async (req, res, next) => {
  try {
    const content = sanitizeText(req.body.content, 1500);
    const rawImage = typeof req.body.image === 'string' ? req.body.image : '';

    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Post content cannot be empty.',
      });
    }

    const image = sanitizeUrl(rawImage);
    if (image === null) {
      return res.status(400).json({
        success: false,
        message: 'Post image must be a valid http:// or https:// URL.',
      });
    }

    const post = await Post.create({
      author: req.user._id,
      content,
      image,
    });

    await post.populate('author', 'name username profilePicture');

    res.status(201).json({
      success: true,
      message: 'Post published successfully.',
      post: formatPost(post, req.user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Edit a post (owner only)
 * @route   PUT /api/posts/:id
 * @access  Private
 */
const updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this post.',
      });
    }

    if (req.body.content !== undefined) {
      const content = sanitizeText(req.body.content, 1500);
      if (!content) {
        return res.status(400).json({
          success: false,
          message: 'Post content cannot be empty.',
        });
      }
      post.content = content;
    }

    if (req.body.image !== undefined) {
      const image = sanitizeUrl(req.body.image);
      if (image === null) {
        return res.status(400).json({
          success: false,
          message: 'Post image must be a valid http:// or https:// URL.',
        });
      }
      post.image = image;
    }

    await post.save();
    await post.populate('author', 'name username profilePicture');

    res.status(200).json({
      success: true,
      message: 'Post updated successfully.',
      post: formatPost(post, req.user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a post (owner only)
 * @route   DELETE /api/posts/:id
 * @access  Private
 */
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this post.',
      });
    }

    await Promise.all([
      Comment.deleteMany({ post: post._id }),
      Notification.deleteMany({ post: post._id }),
      User.updateMany({ savedPosts: post._id }, { $pull: { savedPosts: post._id } }),
      post.deleteOne(),
    ]);

    res.status(200).json({
      success: true,
      message: 'Post deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Toggle like / unlike on a post
 * @route   POST /api/posts/:id/like
 * @access  Private
 */
const toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).select('author likes');
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const userId = req.user._id;
    const alreadyLiked = post.likes.some((id) => String(id) === String(userId));

    const updatedPost = await Post.findByIdAndUpdate(
      post._id,
      alreadyLiked ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } },
      { new: true }
    ).select('likes');

    if (!alreadyLiked && String(post.author) !== String(userId)) {
      const existingNotif = await Notification.findOne({
        recipient: post.author,
        sender: userId,
        type: 'like',
        post: post._id,
      });

      if (!existingNotif) {
        await Notification.create({
          recipient: post.author,
          sender: userId,
          type: 'like',
          post: post._id,
        });
      }
    }

    res.status(200).json({
      success: true,
      isLiked: !alreadyLiked,
      likesCount: updatedPost.likes.length,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Toggle save / unsave bookmark on a post
 * @route   POST /api/posts/:id/save
 * @access  Private
 */
const toggleSave = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).select('_id');
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const user = await User.findById(req.user._id).select('savedPosts');
    const alreadySaved = (user.savedPosts || []).some((id) => String(id) === String(post._id));

    await User.findByIdAndUpdate(
      req.user._id,
      alreadySaved ? { $pull: { savedPosts: post._id } } : { $addToSet: { savedPosts: post._id } }
    );

    res.status(200).json({
      success: true,
      isSaved: !alreadySaved,
      message: alreadySaved ? 'Removed from saved posts.' : 'Post saved.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPosts,
  getTrending,
  getSavedPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  toggleSave,
};

const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { sanitizeText } = require('../utils/sanitize');

const formatComment = (comment, currentUser = null) => {
  const currentId = currentUser ? String(currentUser._id) : null;
  const authorObj =
    comment.author && typeof comment.author === 'object' && comment.author._id
      ? {
          _id: comment.author._id,
          name: comment.author.name,
          username: comment.author.username,
          profilePicture: comment.author.profilePicture || '',
        }
      : { _id: comment.author, name: 'Unknown User', username: 'unknown', profilePicture: '' };

  return {
    _id: comment._id,
    post: comment.post,
    author: authorObj,
    text: comment.text,
    isOwner: currentId ? String(authorObj._id) === currentId : false,
    createdAt: comment.createdAt,
  };
};

/**
 * @desc    Get comments for a post
 * @route   GET /api/posts/:id/comments
 * @access  Public
 */
const getCommentsByPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).select('_id');
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const comments = await Comment.find({ post: post._id })
      .populate('author', 'name username profilePicture')
      .sort({ createdAt: 1 })
      .lean();

    res.status(200).json({
      success: true,
      comments: comments.map((c) => formatComment(c, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Add a comment to a post
 * @route   POST /api/posts/:id/comments
 * @access  Private
 */
const addComment = async (req, res, next) => {
  try {
    const text = sanitizeText(req.body.text, 600);
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty.',
      });
    }

    const post = await Post.findById(req.params.id).select('author comments');
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.',
      });
    }

    const comment = await Comment.create({
      post: post._id,
      author: req.user._id,
      text,
    });

    await Post.findByIdAndUpdate(post._id, {
      $addToSet: { comments: comment._id },
    });

    if (String(post.author) !== String(req.user._id)) {
      await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'comment',
        post: post._id,
      });
    }

    await comment.populate('author', 'name username profilePicture');

    const updatedPost = await Post.findById(post._id).select('comments');

    res.status(201).json({
      success: true,
      message: 'Comment posted.',
      comment: formatComment(comment, req.user),
      commentsCount: updatedPost ? updatedPost.comments.length : 1,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a comment (owner only)
 * @route   DELETE /api/comments/:id
 * @access  Private
 */
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found.',
      });
    }

    if (String(comment.author) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this comment.',
      });
    }

    const postId = comment.post;
    await Promise.all([
      Post.findByIdAndUpdate(postId, { $pull: { comments: comment._id } }),
      comment.deleteOne(),
    ]);

    const updatedPost = await Post.findById(postId).select('comments');

    res.status(200).json({
      success: true,
      message: 'Comment deleted.',
      commentsCount: updatedPost ? updatedPost.comments.length : 0,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCommentsByPost,
  addComment,
  deleteComment,
};

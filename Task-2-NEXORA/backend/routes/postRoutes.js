const express = require('express');
const router = express.Router();
const {
  getPosts,
  getTrending,
  getSavedPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  toggleSave,
} = require('../controllers/postController');
const { getCommentsByPost, addComment } = require('../controllers/commentController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { validateObjectIdParam } = require('../middleware/validateMiddleware');

// Static routes MUST come before /:id
router.get('/trending', optionalAuth, getTrending);
router.get('/saved', protect, getSavedPosts);

// Post collection routes
router.route('/')
  .get(optionalAuth, getPosts)
  .post(protect, createPost);

// Single post routes
router.route('/:id')
  .get(validateObjectIdParam('id'), optionalAuth, getPostById)
  .put(validateObjectIdParam('id'), protect, updatePost)
  .delete(validateObjectIdParam('id'), protect, deletePost);

router.post('/:id/like', validateObjectIdParam('id'), protect, toggleLike);
router.post('/:id/save', validateObjectIdParam('id'), protect, toggleSave);

// Nested comment routes
router.route('/:id/comments')
  .get(validateObjectIdParam('id'), optionalAuth, getCommentsByPost)
  .post(validateObjectIdParam('id'), protect, addComment);

module.exports = router;

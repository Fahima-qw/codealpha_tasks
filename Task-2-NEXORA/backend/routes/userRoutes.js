const express = require('express');
const router = express.Router();
const {
  searchUsers,
  getSuggestedUsers,
  getUserProfile,
  updateProfile,
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
} = require('../controllers/userController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { validateObjectIdParam } = require('../middleware/validateMiddleware');

// Static routes MUST come before /:id
router.get('/search', optionalAuth, searchUsers);
router.get('/suggestions', optionalAuth, getSuggestedUsers);
router.put('/profile', protect, updateProfile);

// Dynamic user routes
router.get('/:id', optionalAuth, getUserProfile);
router.get('/:id/followers', validateObjectIdParam('id'), optionalAuth, getFollowers);
router.get('/:id/following', validateObjectIdParam('id'), optionalAuth, getFollowing);
router.post('/:id/follow', validateObjectIdParam('id'), protect, followUser);
router.delete('/:id/follow', validateObjectIdParam('id'), protect, unfollowUser);

module.exports = router;

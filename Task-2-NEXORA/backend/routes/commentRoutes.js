const express = require('express');
const router = express.Router();
const { deleteComment } = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectIdParam } = require('../middleware/validateMiddleware');

router.delete('/:id', validateObjectIdParam('id'), protect, deleteComment);

module.exports = router;

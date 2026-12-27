const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  post: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post',
    required: [true, 'Post reference is required.'],
    index: true,
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Comment author is required.'],
  },
  text: {
    type: String,
    required: [true, 'Comment text is required.'],
    trim: true,
    minlength: [1, 'Comment cannot be empty.'],
    maxlength: [600, 'Comment cannot exceed 600 characters.'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Comment', commentSchema);

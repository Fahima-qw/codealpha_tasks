const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Post author is required.'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Post content is required.'],
      trim: true,
      minlength: [1, 'Post content cannot be empty.'],
      maxlength: [1500, 'Post content cannot exceed 1500 characters.'],
    },
    image: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (value) => {
          if (!value) return true;
          try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Post image must be a valid HTTP/HTTPS URL.',
      },
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    comments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comment',
      },
    ],
  },
  {
    timestamps: true,
  }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ content: 'text' });

module.exports = mongoose.model('Post', postSchema);

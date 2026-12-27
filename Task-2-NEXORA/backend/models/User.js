const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Full name is required.'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters.'],
    maxlength: [60, 'Name cannot exceed 60 characters.'],
  },
  username: {
    type: String,
    required: [true, 'Username is required.'],
    unique: true,
    lowercase: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters.'],
    maxlength: [24, 'Username cannot exceed 24 characters.'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores.'],
  },
  email: {
    type: String,
    required: [true, 'Email address is required.'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Please enter a valid email address.'],
  },
  password: {
    type: String,
    required: [true, 'Password is required.'],
    minlength: [6, 'Password must be at least 6 characters.'],
    select: false,
  },
  bio: {
    type: String,
    default: '',
    maxlength: [240, 'Bio cannot exceed 240 characters.'],
    trim: true,
  },
  profilePicture: {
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
      message: 'Profile picture must be a valid HTTP/HTTPS URL.',
    },
  },
  followers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  following: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  savedPosts: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

userSchema.index({ name: 'text', username: 'text' });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    _id: this._id,
    name: this.name,
    username: this.username,
    email: this.email,
    bio: this.bio || '',
    profilePicture: this.profilePicture || '',
    followers: this.followers || [],
    following: this.following || [],
    followersCount: Array.isArray(this.followers) ? this.followers.length : 0,
    followingCount: Array.isArray(this.following) ? this.following.length : 0,
    savedPosts: this.savedPosts || [],
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);

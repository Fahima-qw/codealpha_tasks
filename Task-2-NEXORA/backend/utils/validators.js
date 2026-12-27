const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);

const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim().toLowerCase());

const isValidUsername = (username) => typeof username === 'string' && USERNAME_REGEX.test(username.trim());

const isValidPassword = (password) => typeof password === 'string' && password.length >= 6 && password.length <= 128;

const extractHashtags = (content) => {
  if (typeof content !== 'string') return [];
  const matches = content.match(/#([a-zA-Z0-9_]{2,32})/g);
  if (!matches) return [];
  return [...new Set(matches.map((tag) => tag.slice(1).toLowerCase()))];
};

module.exports = {
  isValidObjectId,
  isValidEmail,
  isValidUsername,
  isValidPassword,
  extractHashtags,
};

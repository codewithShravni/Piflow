const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    passwordHash: {
      type: String,
      required: true,
    },
    schedulingMode: {
      type: String,
      enum: ['LSTF', 'STRICT', 'FAIR'],
      default: 'LSTF',
    },
    weights: {
      w1: { type: Number, default: 2.0 }, // Deadline weight
      w2: { type: Number, default: 1.0 }, // Importance weight
      w3: { type: Number, default: 0.5 }, // Estimated time weight
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');

const practiceAttemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mode: {
      type: String,
      enum: ['aptitude', 'technical', 'coding', 'hr'],
      required: true,
    },
    company: {
      type: String,
      default: 'All',
    },
    category: {
      type: String,
      default: 'Mixed',
    },
    totalQuestions: {
      type: Number,
      required: true,
    },
    correctCount: {
      type: Number,
      required: true,
    },
    scorePercentage: {
      type: Number,
      required: true,
    },
    durationSeconds: {
      type: Number,
      default: 0,
    },
    details: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PracticeAttempt', practiceAttemptSchema);


const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['aptitude', 'technical', 'coding', 'hr'],
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      default: 'General',
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    title: {
      type: String,
      required: true,
    },
    prompt: {
      type: String,
      required: true,
    },
    options: {
      type: [String],
      default: [],
    },
    correctOptionIndex: {
      type: Number,
      default: 0,
    },
    explanation: {
      type: String,
      default: '',
    },
    constraints: {
      type: String,
      default: '',
    },
    sampleInput: {
      type: String,
      default: '',
    },
    sampleOutput: {
      type: String,
      default: '',
    },
    hints: {
      type: [String],
      default: [],
    },
    starterCode: {
      javascript: { type: String, default: '' },
      python: { type: String, default: '' },
      cpp: { type: String, default: '' },
      java: { type: String, default: '' },
    },
    testCases: [
      {
        input: { type: String, default: '' },
        expectedOutput: { type: String, default: '' },
      },
    ],
    solutionApproach: {
      type: String,
      default: '',
    },
    idealAnswer: {
      type: String,
      default: '',
    },
    keyPoints: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);


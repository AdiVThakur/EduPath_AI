const mongoose = require('mongoose');

const interviewTurnSchema = new mongoose.Schema({
  index: { type: Number, required: true },
  type: { type: String, enum: ['Technical', 'Behavioral', 'System/Scenario'], default: 'Technical' },
  question: { type: String, required: true },
  expectedKeyPoints: { type: [String], default: [] },
  userAnswer: { type: String, default: '' },
  score: { type: Number, default: 0 },
  fluencyCheck: { type: String, default: '' },
  feedback: { type: String, default: '' },
  strengths: { type: [String], default: [] },
  improvements: { type: [String], default: [] },
  answeredAt: { type: Date },
});

const mockInterviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetRole: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['Entry-Level', 'Intermediate', 'Advanced'],
      default: 'Entry-Level',
    },
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress',
    },
    questions: {
      type: [interviewTurnSchema],
      default: [],
    },
    overallScore: {
      type: Number,
      default: 0,
    },
    overallSummary: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MockInterview', mockInterviewSchema);


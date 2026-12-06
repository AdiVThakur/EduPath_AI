const mongoose = require('mongoose');

const resumeAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fileName: {
      type: String,
      default: 'Pasted Resume',
    },
    targetRole: {
      type: String,
      required: true,
    },
    jobDescription: {
      type: String,
      default: '',
    },
    atsScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchedKeywords: {
      type: [String],
      default: [],
    },
    missingKeywords: {
      type: [String],
      default: [],
    },
    sectionFeedback: [
      {
        section: { type: String },
        status: { type: String },
        comment: { type: String },
      },
    ],
    suggestions: {
      type: [String],
      default: [],
    },
    summary: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);


const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
    },
    degree: {
      type: String,
      default: 'B.Tech',
      trim: true,
    },
    branch: {
      type: String,
      default: 'Computer Science & Engineering',
      trim: true,
    },
    cgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: 7.5,
    },
    passingYear: {
      type: Number,
      default: new Date().getFullYear() + 1,
    },
    skills: {
      type: [String],
      default: [],
    },
    certifications: {
      type: [String],
      default: [],
    },
    targetRole: {
      type: String,
      default: 'Full Stack Developer',
      trim: true,
    },
    careerAspirations: {
      type: String,
      default: '',
      trim: true,
    },
    baselineAssessment: {
      completed: { type: Boolean, default: false },
      score: { type: Number, default: 0 },
      breakdown: {
        fundamentals: { type: Number, default: 0 },
        problemSolving: { type: Number, default: 0 },
        systemDesign: { type: Number, default: 0 },
        communication: { type: Number, default: 0 },
      },
      completedAt: { type: Date },
    },
    careerGuidance: {
      recommendations: { type: [mongoose.Schema.Types.Mixed], default: [] },
      generatedAt: { type: Date },
    },
    skillGapAnalysis: {
      targetRole: { type: String, default: '' },
      jobDescription: { type: String, default: '' },
      matchPercentage: { type: Number, default: 0 },
      matchedSkills: { type: [mongoose.Schema.Types.Mixed], default: [] },
      missingCompetencies: { type: [mongoose.Schema.Types.Mixed], default: [] },
      summary: { type: String, default: '' },
      analyzedAt: { type: Date },
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);


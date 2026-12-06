const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    type: { type: String, default: 'Article' },
    url: { type: String, default: '' },
  },
  { _id: false }
);

const milestoneSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  topics: { type: [String], default: [] },
  resources: { type: [resourceSchema], default: [] },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
});

const phaseSchema = new mongoose.Schema({
  phaseNumber: { type: Number, required: true },
  title: { type: String, required: true },
  duration: { type: String, default: '2 Weeks' },
  weeklyGoals: { type: [String], default: [] },
  milestones: { type: [milestoneSchema], default: [] },
});

const roadmapSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetRole: { type: String, required: true },
    title: { type: String, required: true },
    overview: { type: String, default: '' },
    estimatedWeeks: { type: Number, default: 8 },
    completionPercentage: { type: Number, default: 0 },
    phases: { type: [phaseSchema], default: [] },
  },
  { timestamps: true }
);

roadmapSchema.methods.recalculateProgress = function () {
  let total = 0;
  let completed = 0;
  this.phases.forEach((phase) => {
    phase.milestones.forEach((m) => {
      total += 1;
      if (m.completed) completed += 1;
    });
  });
  this.completionPercentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return this.completionPercentage;
};

module.exports = mongoose.model('Roadmap', roadmapSchema);


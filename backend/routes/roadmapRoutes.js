const express = require('express');
const Roadmap = require('../models/Roadmap');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { generateLearningRoadmap } = require('../services/geminiService');

const router = express.Router();

// GET /api/roadmap
router.get('/', protect, async (req, res, next) => {
  try {
    const roadmaps = await Roadmap.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({
      roadmap: roadmaps[0] || null,
      history: roadmaps,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/roadmap/generate
router.post('/generate', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const targetRole = req.body.targetRole || user.targetRole || 'Full Stack Developer';
    const missingCompetencies =
      req.body.missingCompetencies ||
      user.skillGapAnalysis?.missingCompetencies ||
      [];

    const generated = await generateLearningRoadmap(
      user,
      targetRole,
      missingCompetencies
    );

    const roadmap = new Roadmap({
      user: user._id,
      targetRole,
      title: generated.title,
      overview: generated.overview,
      estimatedWeeks: generated.estimatedWeeks || 8,
      phases: (generated.phases || []).map((p) => ({
        phaseNumber: p.phaseNumber,
        title: p.title,
        duration: p.duration,
        weeklyGoals: p.weeklyGoals || [],
        milestones: (p.milestones || []).map((m) => ({
          title: m.title,
          description: m.description,
          topics: m.topics || [],
          resources: m.resources || [],
          completed: false,
        })),
      })),
    });

    roadmap.recalculateProgress();
    await roadmap.save();

    res.status(201).json({
      roadmap,
      isFallback: generated.isFallback,
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/roadmap/:roadmapId/milestone/:milestoneId
router.patch('/:roadmapId/milestone/:milestoneId', protect, async (req, res, next) => {
  try {
    const roadmap = await Roadmap.findOne({
      _id: req.params.roadmapId,
      user: req.user._id,
    });
    if (!roadmap) {
      return res.status(404).json({ message: 'Roadmap not found' });
    }

    let found = false;
    for (const phase of roadmap.phases) {
      const milestone = phase.milestones.id(req.params.milestoneId);
      if (milestone) {
        milestone.completed =
          req.body.completed !== undefined ? Boolean(req.body.completed) : !milestone.completed;
        milestone.completedAt = milestone.completed ? new Date() : null;
        found = true;
        break;
      }
    }

    if (!found) {
      return res.status(404).json({ message: 'Milestone not found' });
    }

    roadmap.recalculateProgress();
    await roadmap.save();

    res.json({ roadmap });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


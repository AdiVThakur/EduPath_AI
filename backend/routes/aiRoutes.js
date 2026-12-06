const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const {
  generateCareerGuidance,
  analyzeSkillGap,
} = require('../services/geminiService');

const router = express.Router();

// POST /api/ai/career-guidance
router.post('/career-guidance', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const result = await generateCareerGuidance(user);
    user.careerGuidance = {
      recommendations: result.recommendations,
      generatedAt: new Date(),
    };
    await user.save();

    res.json({
      recommendations: result.recommendations,
      isFallback: result.isFallback,
      generatedAt: user.careerGuidance.generatedAt,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/ai/skill-gap
router.post('/skill-gap', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const targetRole = req.body.targetRole || user.targetRole || 'Full Stack Developer';
    const jobDescription = req.body.jobDescription || '';

    const result = await analyzeSkillGap(user, targetRole, jobDescription);

    user.skillGapAnalysis = {
      targetRole: result.targetRole || targetRole,
      jobDescription,
      matchPercentage: result.matchPercentage,
      matchedSkills: result.matchedSkills,
      missingCompetencies: result.missingCompetencies,
      summary: result.summary,
      analyzedAt: new Date(),
    };
    if (req.body.targetRole) {
      user.targetRole = req.body.targetRole;
    }
    await user.save();

    res.json({
      analysis: user.skillGapAnalysis,
      isFallback: result.isFallback,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


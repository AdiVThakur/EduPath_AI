const express = require('express');
const User = require('../models/User');
const Roadmap = require('../models/Roadmap');
const PracticeAttempt = require('../models/PracticeAttempt');
const MockInterview = require('../models/MockInterview');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const computeStudentMetrics = async (user) => {
  const [latestRoadmap, practiceAttempts, interviews, latestResume] = await Promise.all([
    Roadmap.findOne({ user: user._id }).sort({ createdAt: -1 }),
    PracticeAttempt.find({ user: user._id }).sort({ createdAt: -1 }),
    MockInterview.find({ user: user._id, status: 'completed' }).sort({ createdAt: -1 }),
    ResumeAnalysis.findOne({ user: user._id }).sort({ createdAt: -1 }),
  ]);

  const assessmentScore = user.baselineAssessment?.completed
    ? user.baselineAssessment.score
    : 0;

  const roadmapProgress = latestRoadmap ? latestRoadmap.completionPercentage : 0;

  const practiceAvg = practiceAttempts.length
    ? Math.round(
        practiceAttempts.reduce((acc, a) => acc + (a.scorePercentage || 0), 0) /
          practiceAttempts.length
      )
    : 0;

  const interviewScore = interviews.length
    ? Math.round(
        (interviews.reduce((acc, i) => acc + (i.overallScore || 0), 0) /
          interviews.length) *
          10
      )
    : 0;

  const resumeMatchScore = latestResume ? latestResume.atsScore : 0;

  // Weighted Composite Placement Readiness Index (0-100%)
  const readinessIndex = Math.round(
    assessmentScore * 0.15 +
      roadmapProgress * 0.25 +
      practiceAvg * 0.25 +
      interviewScore * 0.2 +
      resumeMatchScore * 0.15
  );

  // Category-wise practice averages
  const byMode = { aptitude: [], technical: [], coding: [], hr: [] };
  practiceAttempts.forEach((a) => {
    if (byMode[a.mode]) byMode[a.mode].push(a.scorePercentage);
  });
  const avgOf = (arr) =>
    arr.length ? Math.round(arr.reduce((x, y) => x + y, 0) / arr.length) : 0;

  return {
    readinessIndex,
    components: {
      assessmentScore,
      roadmapProgress,
      practiceAvg,
      interviewScore,
      resumeMatchScore,
    },
    radarData: [
      { metric: 'Baseline Quiz', score: assessmentScore, fullMark: 100 },
      { metric: 'Roadmap', score: roadmapProgress, fullMark: 100 },
      { metric: 'Practice Tests', score: practiceAvg, fullMark: 100 },
      { metric: 'Mock Interview', score: interviewScore, fullMark: 100 },
      { metric: 'Resume ATS', score: resumeMatchScore, fullMark: 100 },
    ],
    practiceByMode: [
      { category: 'Aptitude', score: avgOf(byMode.aptitude), attempts: byMode.aptitude.length },
      { category: 'Technical', score: avgOf(byMode.technical), attempts: byMode.technical.length },
      { category: 'Coding', score: avgOf(byMode.coding), attempts: byMode.coding.length },
      { category: 'HR Prep', score: avgOf(byMode.hr), attempts: byMode.hr.length },
    ],
    recentTrend: practiceAttempts
      .slice(0, 8)
      .reverse()
      .map((a, idx) => ({
        label: `${a.mode.toUpperCase()} #${idx + 1}`,
        score: a.scorePercentage,
        date: a.createdAt,
      })),
    counts: {
      practiceAttempts: practiceAttempts.length,
      completedInterviews: interviews.length,
      resumeScans: latestResume ? 1 : 0,
      hasRoadmap: Boolean(latestRoadmap),
      hasSkillGap: Boolean(user.skillGapAnalysis?.analyzedAt),
    },
  };
};

// GET /api/analytics/readiness & /api/analytics/dashboard
const handleStudentReadiness = async (req, res, next) => {
  try {
    const metrics = await computeStudentMetrics(req.user);
    res.json(metrics);
  } catch (error) {
    next(error);
  }
};

router.get('/readiness', protect, handleStudentReadiness);
router.get('/dashboard', protect, handleStudentReadiness);

// GET /api/analytics/admin/cohort
router.get('/admin/cohort', protect, requireAdmin, async (req, res, next) => {
  try {
    const students = await User.find({ role: 'student' }).select('-password');
    const studentMetrics = await Promise.all(
      students.map(async (student) => {
        const m = await computeStudentMetrics(student);
        return {
          _id: student._id,
          fullName: student.fullName,
          email: student.email,
          branch: student.branch,
          degree: student.degree,
          cgpa: student.cgpa,
          passingYear: student.passingYear,
          targetRole: student.targetRole,
          readinessIndex: m.readinessIndex,
          components: m.components,
        };
      })
    );

    const totalStudents = studentMetrics.length;
    const avgReadiness = totalStudents
      ? Math.round(
          studentMetrics.reduce((acc, s) => acc + s.readinessIndex, 0) /
            totalStudents
        )
      : 0;

    const tiers = {
      ready: studentMetrics.filter((s) => s.readinessIndex >= 75).length,
      onTrack: studentMetrics.filter(
        (s) => s.readinessIndex >= 50 && s.readinessIndex < 75
      ).length,
      needsAttention: studentMetrics.filter((s) => s.readinessIndex < 50).length,
    };

    const branchMap = {};
    studentMetrics.forEach((s) => {
      const b = s.branch || 'Other';
      if (!branchMap[b]) branchMap[b] = { total: 0, count: 0 };
      branchMap[b].total += s.readinessIndex;
      branchMap[b].count += 1;
    });

    const branchBreakdown = Object.entries(branchMap).map(([branch, info]) => ({
      branch,
      avgReadiness: Math.round(info.total / info.count),
      students: info.count,
    }));

    res.json({
      totalStudents,
      avgReadiness,
      tiers,
      branchBreakdown,
      students: studentMetrics.sort((a, b) => b.readinessIndex - a.readinessIndex),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


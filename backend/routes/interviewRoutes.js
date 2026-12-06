const express = require('express');
const MockInterview = require('../models/MockInterview');
const { protect } = require('../middleware/auth');
const {
  generateInterviewQuestions,
  evaluateInterviewAnswer,
} = require('../services/geminiService');

const router = express.Router();

// GET /api/interview
router.get('/', protect, async (req, res, next) => {
  try {
    const interviews = await MockInterview.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ interviews });
  } catch (error) {
    next(error);
  }
});

// POST /api/interview/start
router.post('/start', protect, async (req, res, next) => {
  try {
    const targetRole = req.body.targetRole || req.user.targetRole || 'Full Stack Developer';
    const difficulty = req.body.difficulty || 'Entry-Level';

    const generated = await generateInterviewQuestions(
      targetRole,
      difficulty,
      req.user.skills || []
    );

    const interview = await MockInterview.create({
      user: req.user._id,
      targetRole,
      difficulty,
      status: 'in_progress',
      questions: (generated.questions || []).slice(0, 5).map((q, idx) => ({
        index: q.index || idx + 1,
        type: ['Technical', 'Behavioral', 'System/Scenario'].includes(q.type)
          ? q.type
          : 'Technical',
        question: q.question,
        expectedKeyPoints: q.expectedKeyPoints || [],
      })),
    });

    res.status(201).json({
      interview,
      isFallback: generated.isFallback,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/interview/:id/answer
router.post('/:id/answer', protect, async (req, res, next) => {
  try {
    const { questionIndex, userAnswer } = req.body;
    if (!userAnswer || !String(userAnswer).trim()) {
      return res.status(400).json({ message: 'Please provide an answer before submitting' });
    }

    const interview = await MockInterview.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!interview) {
      return res.status(404).json({ message: 'Interview session not found' });
    }

    const qItem = interview.questions.find((q) => q.index === Number(questionIndex));
    if (!qItem) {
      return res.status(404).json({ message: 'Question not found in session' });
    }

    const evaluation = await evaluateInterviewAnswer(
      interview.targetRole,
      qItem,
      userAnswer
    );

    qItem.userAnswer = userAnswer;
    qItem.score = evaluation.score;
    qItem.fluencyCheck = evaluation.fluencyCheck;
    qItem.feedback = evaluation.feedback;
    qItem.strengths = evaluation.strengths || [];
    qItem.improvements = evaluation.improvements || [];
    qItem.answeredAt = new Date();

    const answeredQuestions = interview.questions.filter(
      (q) => q.userAnswer && q.userAnswer.trim().length > 0
    );

    if (answeredQuestions.length === interview.questions.length) {
      interview.status = 'completed';
      const avg =
        answeredQuestions.reduce((acc, q) => acc + (q.score || 0), 0) /
        answeredQuestions.length;
      interview.overallScore = Math.round(avg * 10) / 10;
      interview.overallSummary =
        interview.overallScore >= 7.5
          ? `Strong mock interview performance (${interview.overallScore}/10) for ${interview.targetRole}. You demonstrated solid technical clarity and structured responses.`
          : interview.overallScore >= 5.5
          ? `Good baseline performance (${interview.overallScore}/10). Deepen architectural examples and include measurable project outcomes to reach placement-ready excellence.`
          : `Developing performance (${interview.overallScore}/10). Review core fundamentals and practice explaining concepts using structured examples.`;
    }

    await interview.save();

    res.json({
      interview,
      evaluation,
      isFallback: evaluation.isFallback,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/interview/:id
router.get('/:id', protect, async (req, res, next) => {
  try {
    const interview = await MockInterview.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!interview) {
      return res.status(404).json({ message: 'Interview session not found' });
    }
    res.json({ interview });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


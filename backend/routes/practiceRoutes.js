const express = require('express');
const vm = require('vm');
const Question = require('../models/Question');
const PracticeAttempt = require('../models/PracticeAttempt');
const { protect, requireAdmin } = require('../middleware/auth');
const { evaluateCodingSubmission } = require('../services/geminiService');

const router = express.Router();

// GET /api/practice/questions
router.get('/questions', protect, async (req, res, next) => {
  try {
    const { type, company, category, difficulty } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (company && company !== 'All') filter.company = company;
    if (category && category !== 'All') filter.category = category;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;

    const questions = await Question.find(filter).sort({ createdAt: 1 });

    // For MCQs, hide correctOptionIndex on initial fetch if mode is quiz?
    // Returning full payload or keeping answer check server-side in /submit is cleaner,
    // while still returning hints/starterCode/idealAnswer for coding & HR learning.
    const sanitized = questions.map((q) => {
      const obj = q.toObject();
      if (obj.type === 'aptitude' || obj.type === 'technical') {
        delete obj.correctOptionIndex;
        delete obj.explanation;
      }
      return obj;
    });

    res.json({ questions: sanitized });
  } catch (error) {
    next(error);
  }
});

// POST /api/practice/submit (for aptitude, technical MCQs, or HR review)
router.post('/submit', protect, async (req, res, next) => {
  try {
    const { mode, company = 'All', category = 'Mixed', answers = {}, durationSeconds = 0 } = req.body;
    if (!['aptitude', 'technical', 'hr'].includes(mode)) {
      return res.status(400).json({ message: 'Invalid practice mode' });
    }

    const questionIds = Object.keys(answers);
    if (questionIds.length === 0) {
      return res.status(400).json({ message: 'No answers submitted' });
    }

    const questions = await Question.find({ _id: { $in: questionIds } });
    let correctCount = 0;

    const details = questions.map((q) => {
      if (mode === 'hr') {
        const practiced = Boolean(answers[q._id]);
        if (practiced) correctCount += 1;
        return {
          questionId: q._id,
          title: q.title,
          practiced,
        };
      }
      const selected = Number(answers[q._id]);
      const isCorrect = selected === q.correctOptionIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q._id,
        title: q.title,
        prompt: q.prompt,
        options: q.options,
        selectedOptionIndex: selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = questions.length;
    const scorePercentage = totalQuestions
      ? Math.round((correctCount / totalQuestions) * 100)
      : 0;

    const attempt = await PracticeAttempt.create({
      user: req.user._id,
      mode,
      company,
      category,
      totalQuestions,
      correctCount,
      scorePercentage,
      durationSeconds,
      details,
    });

    res.status(201).json({
      attempt,
      scorePercentage,
      correctCount,
      totalQuestions,
      details,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/practice/coding/check
router.post('/coding/check', protect, async (req, res, next) => {
  try {
    const { questionId, language = 'javascript', code = '', submitAttempt = false } = req.body;
    const question = await Question.findById(questionId);
    if (!question || question.type !== 'coding') {
      return res.status(404).json({ message: 'Coding question not found' });
    }

    let testResults = [];
    let passedAll = false;
    let score = 0;
    let feedback = '';
    let timeComplexity = '';
    let spaceComplexity = '';

    if (language === 'javascript' && question.testCases && question.testCases.length > 0) {
      let passedCount = 0;
      for (const tc of question.testCases) {
        try {
          const sandbox = {
            result: null,
            __input: tc.input,
          };
          const scriptCode = `
            ${code}
            if (typeof solve !== 'function') {
              throw new Error('Please define a function named solve(input)');
            }
            result = solve(__input);
          `;
          vm.createContext(sandbox);
          vm.runInContext(scriptCode, sandbox, { timeout: 1000 });
          const actual =
            typeof sandbox.result === 'object'
              ? JSON.stringify(sandbox.result)
              : String(sandbox.result);
          const expected = String(tc.expectedOutput).trim();
          const passed = actual.trim() === expected;
          if (passed) passedCount += 1;
          testResults.push({
            input: tc.input,
            expectedOutput: expected,
            actualOutput: actual.trim(),
            passed,
          });
        } catch (err) {
          testResults.push({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            actualOutput: `Error: ${err.message}`,
            passed: false,
          });
        }
      }
      passedAll = passedCount === question.testCases.length;
      score = Math.round((passedCount / question.testCases.length) * 100);
      feedback = passedAll
        ? `All ${passedCount}/${question.testCases.length} test cases passed!`
        : `Passed ${passedCount}/${question.testCases.length} test cases. Check edge cases and output format.`;
    } else {
      const aiEval = await evaluateCodingSubmission(question, language, code);
      passedAll = aiEval.passed;
      score = aiEval.score;
      feedback = aiEval.feedback;
      timeComplexity = aiEval.timeComplexity;
      spaceComplexity = aiEval.spaceComplexity;
    }

    if (submitAttempt) {
      await PracticeAttempt.create({
        user: req.user._id,
        mode: 'coding',
        company: question.company || 'General',
        category: question.category || 'Algorithms',
        totalQuestions: 1,
        correctCount: passedAll ? 1 : 0,
        scorePercentage: score,
        details: [
          {
            questionId: question._id,
            title: question.title,
            language,
            passed: passedAll,
          },
        ],
      });
    }

    res.json({
      passed: passedAll,
      score,
      feedback,
      timeComplexity,
      spaceComplexity,
      testResults,
      solutionApproach: question.solutionApproach,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/practice/history
router.get('/history', protect, async (req, res, next) => {
  try {
    const attempts = await PracticeAttempt.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(25);
    res.json({ attempts });
  } catch (error) {
    next(error);
  }
});

// ================= ADMIN QUESTION BANK MANAGEMENT =================

// GET /api/practice/admin/questions
router.get('/admin/questions', protect, requireAdmin, async (req, res, next) => {
  try {
    const { type, company, search } = req.query;
    const filter = {};
    if (type && type !== 'All') filter.type = type;
    if (company && company !== 'All') filter.company = company;
    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { prompt: { $regex: search.trim(), $options: 'i' } },
        { category: { $regex: search.trim(), $options: 'i' } },
      ];
    }

    const questions = await Question.find(filter).sort({ createdAt: -1 });
    res.json({ questions });
  } catch (error) {
    next(error);
  }
});

// POST /api/practice/admin/questions
router.post('/admin/questions', protect, requireAdmin, async (req, res, next) => {
  try {
    const {
      type,
      category,
      company = 'General',
      difficulty = 'Medium',
      title,
      prompt,
      options = [],
      correctOptionIndex = 0,
      explanation = '',
      constraints = '',
      sampleInput = '',
      sampleOutput = '',
      hints = [],
      solutionApproach = '',
      idealAnswer = '',
      keyPoints = [],
    } = req.body;

    if (!type || !category || !title || !prompt) {
      return res.status(400).json({
        message: 'Type, category, title, and prompt are required',
      });
    }

    const created = await Question.create({
      type,
      category,
      company,
      difficulty,
      title,
      prompt,
      options,
      correctOptionIndex: Number(correctOptionIndex) || 0,
      explanation,
      constraints,
      sampleInput,
      sampleOutput,
      hints,
      solutionApproach,
      idealAnswer,
      keyPoints,
    });

    res.status(201).json({ question: created });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/practice/admin/questions/:id
router.delete('/admin/questions/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Question not found' });
    }
    res.json({ message: 'Question deleted successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

const BASELINE_QUIZ = [
  {
    id: 'b1',
    domain: 'fundamentals',
    question: 'What is the worst-case time complexity of searching for an element in a balanced Binary Search Tree (BST)?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
  },
  {
    id: 'b2',
    domain: 'fundamentals',
    question: 'Which HTTP status code indicates that a request succeeded and a new resource was created?',
    options: ['200 OK', '201 Created', '204 No Content', '400 Bad Request'],
    correctIndex: 1,
  },
  {
    id: 'b3',
    domain: 'fundamentals',
    question: 'In relational databases, which property guarantees that a transaction is either fully completed or fully rolled back?',
    options: ['Consistency', 'Isolation', 'Atomicity', 'Durability'],
    correctIndex: 2,
  },
  {
    id: 'b4',
    domain: 'problemSolving',
    question: 'Which data structure is best suited for implementing Breadth-First Search (BFS) on a graph?',
    options: ['Stack', 'Queue', 'Priority Queue only', 'Hash Set only'],
    correctIndex: 1,
  },
  {
    id: 'b5',
    domain: 'problemSolving',
    question: 'If an algorithm processes an array of size n by dividing it in half at each step while doing O(1) work per step, what is its complexity?',
    options: ['O(n)', 'O(log n)', 'O(n^2)', 'O(2^n)'],
    correctIndex: 1,
  },
  {
    id: 'b6',
    domain: 'problemSolving',
    question: 'To check if an array contains duplicate elements in O(n) average time, which structure is optimal?',
    options: ['Linked List', 'Hash Set', 'Binary Tree', 'Stack'],
    correctIndex: 1,
  },
  {
    id: 'b7',
    domain: 'systemDesign',
    question: 'What is the primary purpose of adding a Redis cache layer in front of a relational database?',
    options: [
      'Replace SQL schema constraints',
      'Reduce read latency and database load for frequent queries',
      'Encrypt user passwords',
      'Compile frontend assets faster',
    ],
    correctIndex: 1,
  },
  {
    id: 'b8',
    domain: 'systemDesign',
    question: 'Why do production APIs hash passwords with bcrypt instead of plain SHA-256?',
    options: [
      'bcrypt allows password decryption later',
      'bcrypt is intentionally slow and includes per-password salting',
      'SHA-256 cannot hash strings over 10 characters',
      'bcrypt compresses the database size',
    ],
    correctIndex: 1,
  },
  {
    id: 'b9',
    domain: 'communication',
    question: 'In behavioral interviews, what does the STAR method stand for?',
    options: [
      'Strategy, Tactics, Analysis, Review',
      'Situation, Task, Action, Result',
      'Scope, Timeline, Architecture, Release',
      'Summary, Technicality, Approach, Reflection',
    ],
    correctIndex: 1,
  },
  {
    id: 'b10',
    domain: 'communication',
    question: 'When asked a technical question you do not immediately know the full answer to, what is the best response?',
    options: [
      'Stay silent until you remember',
      'State assumptions clearly, reason from first principles, and explain how you would verify it',
      'Change the topic to another project',
      'Guess confidently without clarifying',
    ],
    correctIndex: 1,
  },
];

// GET /api/profile
router.get('/', protect, async (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/profile
router.put('/', protect, async (req, res, next) => {
  try {
    const allowedFields = [
      'fullName',
      'degree',
      'branch',
      'cgpa',
      'passingYear',
      'skills',
      'certifications',
      'targetRole',
      'careerAspirations',
    ];

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    await user.save();
    const safeUser = await User.findById(user._id).select('-password');
    res.json({ message: 'Profile updated successfully', user: safeUser });
  } catch (error) {
    next(error);
  }
});

// GET /api/profile/assessment-questions
router.get('/assessment-questions', protect, (req, res) => {
  const sanitized = BASELINE_QUIZ.map(({ id, domain, question, options }) => ({
    id,
    domain,
    question,
    options,
  }));
  res.json({ questions: sanitized });
});

// POST /api/profile/assessment
router.post('/assessment', protect, async (req, res, next) => {
  try {
    const { answers } = req.body; // { [questionId]: selectedOptionIndex }
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ message: 'Answers object is required' });
    }

    const domainCounts = {
      fundamentals: { total: 0, correct: 0 },
      problemSolving: { total: 0, correct: 0 },
      systemDesign: { total: 0, correct: 0 },
      communication: { total: 0, correct: 0 },
    };

    let totalCorrect = 0;
    const results = BASELINE_QUIZ.map((q) => {
      const selected = Number(answers[q.id]);
      const isCorrect = selected === q.correctIndex;
      domainCounts[q.domain].total += 1;
      if (isCorrect) {
        totalCorrect += 1;
        domainCounts[q.domain].correct += 1;
      }
      return {
        id: q.id,
        domain: q.domain,
        selectedOption: selected,
        correctIndex: q.correctIndex,
        isCorrect,
      };
    });

    const pct = (c, t) => (t === 0 ? 0 : Math.round((c / t) * 100));
    const overallScore = pct(totalCorrect, BASELINE_QUIZ.length);

    const breakdown = {
      fundamentals: pct(domainCounts.fundamentals.correct, domainCounts.fundamentals.total),
      problemSolving: pct(domainCounts.problemSolving.correct, domainCounts.problemSolving.total),
      systemDesign: pct(domainCounts.systemDesign.correct, domainCounts.systemDesign.total),
      communication: pct(domainCounts.communication.correct, domainCounts.communication.total),
    };

    const user = await User.findById(req.user._id);
    user.baselineAssessment = {
      completed: true,
      score: overallScore,
      breakdown,
      completedAt: new Date(),
    };
    await user.save();

    const safeUser = await User.findById(user._id).select('-password');
    res.json({
      score: overallScore,
      totalCorrect,
      totalQuestions: BASELINE_QUIZ.length,
      breakdown,
      results,
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


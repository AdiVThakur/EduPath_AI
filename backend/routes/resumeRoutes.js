const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const { protect } = require('../middleware/auth');
const { analyzeResumeMatch } = require('../services/geminiService');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are supported for resume upload'));
    }
  },
});

// GET /api/resume/history
router.get('/history', protect, async (req, res, next) => {
  try {
    const analyses = await ResumeAnalysis.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json({ analyses });
  } catch (error) {
    next(error);
  }
});

// POST /api/resume/analyze
router.post('/analyze', protect, upload.single('resumePdf'), async (req, res, next) => {
  try {
    let resumeText = req.body.resumeText || '';
    let fileName = 'Pasted Resume Text';

    if (req.file) {
      fileName = req.file.originalname;
      const parsed = await pdfParse(req.file.buffer);
      resumeText = parsed.text || '';
    }

    if (!resumeText || resumeText.trim().length < 30) {
      return res.status(400).json({
        message: 'Please upload a valid PDF resume with selectable text or paste at least 30 characters of resume text.',
      });
    }

    const targetRole = req.body.targetRole || req.user.targetRole || 'Full Stack Developer';
    const jobDescription = req.body.jobDescription || '';

    const result = await analyzeResumeMatch(resumeText, targetRole, jobDescription);

    const saved = await ResumeAnalysis.create({
      user: req.user._id,
      fileName,
      targetRole,
      jobDescription,
      atsScore: result.atsScore,
      matchedKeywords: result.matchedKeywords || [],
      missingKeywords: result.missingKeywords || [],
      sectionFeedback: result.sectionFeedback || [],
      suggestions: result.suggestions || [],
      summary: result.summary || '',
    });

    res.status(201).json({
      analysis: saved,
      extractedPreview: resumeText.slice(0, 600),
      isFallback: result.isFallback,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


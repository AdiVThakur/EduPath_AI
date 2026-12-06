const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, getJwtSecret } = require('../middleware/auth');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, getJwtSecret(), { expiresIn: '7d' });

const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  degree: user.degree,
  branch: user.branch,
  cgpa: user.cgpa,
  passingYear: user.passingYear,
  skills: user.skills,
  certifications: user.certifications,
  targetRole: user.targetRole,
  careerAspirations: user.careerAspirations,
  baselineAssessment: user.baselineAssessment,
  careerGuidance: user.careerGuidance,
  skillGapAnalysis: user.skillGapAnalysis,
  createdAt: user.createdAt,
});

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      degree,
      branch,
      cgpa,
      passingYear,
      skills,
      certifications,
      targetRole,
      careerAspirations,
    } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      password,
      role: 'student',
      degree: degree || 'B.Tech',
      branch: branch || 'Computer Science & Engineering',
      cgpa: cgpa !== undefined ? Number(cgpa) : 7.5,
      passingYear: passingYear ? Number(passingYear) : new Date().getFullYear() + 1,
      skills: Array.isArray(skills) ? skills : [],
      certifications: Array.isArray(certifications) ? certifications : [],
      targetRole: targetRole || 'Full Stack Developer',
      careerAspirations: careerAspirations || '',
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;


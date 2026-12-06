const http = require('http');
const assert = require('assert');
const mongoose = require('mongoose');
const app = require('../server');
const connectDB = require('../config/db');
const User = require('../models/User');
const Question = require('../models/Question');
const Roadmap = require('../models/Roadmap');
const PracticeAttempt = require('../models/PracticeAttempt');
const MockInterview = require('../models/MockInterview');
const ResumeAnalysis = require('../models/ResumeAnalysis');

// Build a minimal valid PDF buffer containing selectable text for pdf-parse testing
function createSamplePdfBuffer(text) {
  const escaped = text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const stream = `BT /F1 12 Tf 50 750 Td (${escaped}) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

const results = [];
const record = (moduleName, check, passed, details = '') => {
  results.push({ moduleName, check, passed, details });
  const icon = passed ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${moduleName} — ${check}${details ? ` (${details})` : ''}`);
};

async function runE2E() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const BASE = `http://127.0.0.1:${port}/api`;

  const ts = Date.now();
  const studentEmail = `e2e.student.${ts}@edupath.test`;
  const adminEmail = `e2e.admin.${ts}@edupath.test`;
  const password = 'TestPassword@123';

  let studentToken = '';
  let adminToken = '';
  let studentId = null;
  let adminId = null;

  const apiReq = async (path, options = {}) => {
    const res = await fetch(`${BASE}${path}`, options);
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };

  try {
    // Health & Unauthenticated check
    const health = await apiReq('/health');
    assert.strictEqual(health.status, 200);
    record('Core', 'GET /api/health', true, `aiMode=${health.data.aiMode}`);

    const unauth = await apiReq('/profile');
    assert.strictEqual(unauth.status, 401);
    record('Auth Guard', 'Unauthenticated /api/profile returns 401', true);

    // ================= MODULE 1: Auth, Profile & Baseline Assessment =================
    // Even if role: 'admin' is passed on public register, backend must enforce role: 'student'
    const regStudent = await apiReq('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'E2E Test Student',
        email: studentEmail,
        password,
        role: 'admin',
        degree: 'B.Tech',
        branch: 'Computer Science & Engineering',
        cgpa: 8.2,
        passingYear: 2026,
        skills: ['JavaScript', 'React'],
        targetRole: 'Full Stack Developer',
      }),
    });
    assert.strictEqual(regStudent.status, 201);
    assert.strictEqual(regStudent.data.user.role, 'student');
    assert.ok(regStudent.data.token);
    studentId = regStudent.data.user._id;

    // Create temporary admin directly in DB (as admins cannot publicly self-register)
    const createdAdmin = await User.create({
      fullName: 'E2E Test Admin',
      email: adminEmail,
      password,
      role: 'admin',
    });
    adminId = createdAdmin._id;

    const adminLogin = await apiReq('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password }),
    });
    assert.strictEqual(adminLogin.status, 200);
    assert.strictEqual(adminLogin.data.user.role, 'admin');
    adminToken = adminLogin.data.token;

    const badLogin = await apiReq('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password: 'WrongPassword!' }),
    });
    assert.strictEqual(badLogin.status, 401);

    const goodLogin = await apiReq('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: studentEmail, password }),
    });
    assert.strictEqual(goodLogin.status, 200);
    assert.ok(goodLogin.data.token);
    studentToken = goodLogin.data.token;
    record('Module 1: Auth', 'Register, invalid password rejection, & JWT login', true);

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`,
    };

    const getProf = await apiReq('/profile', { headers: authHeaders });
    assert.strictEqual(getProf.status, 200);
    assert.strictEqual(getProf.data.user.email, studentEmail);

    const updProf = await apiReq('/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        degree: 'B.E.',
        cgpa: 8.75,
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Git'],
        certifications: ['AWS Cloud Practitioner'],
        targetRole: 'Full Stack Developer',
      }),
    });
    assert.strictEqual(updProf.status, 200);
    assert.strictEqual(updProf.data.user.cgpa, 8.75);
    assert.strictEqual(updProf.data.user.degree, 'B.E.');
    assert.ok(updProf.data.user.skills.includes('Node.js'));
    record('Module 1: Profile', 'GET & PUT /api/profile persisted', true);

    const quizQs = await apiReq('/profile/assessment-questions', { headers: authHeaders });
    assert.strictEqual(quizQs.status, 200);
    assert.strictEqual(quizQs.data.questions.length, 10);

    const answersPayload = {};
    quizQs.data.questions.forEach((q) => {
      answersPayload[q.id] = 1; // option index 1 is correct on several baseline items
    });
    const quizSubmit = await apiReq('/profile/assessment', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ answers: answersPayload }),
    });
    assert.strictEqual(quizSubmit.status, 200);
    assert.strictEqual(quizSubmit.data.totalQuestions, 10);
    assert.ok(typeof quizSubmit.data.score === 'number');
    assert.strictEqual(quizSubmit.data.user.baselineAssessment.completed, true);
    const baselineScore = quizSubmit.data.score;
    record('Module 1: Baseline Quiz', '10-question assessment graded & persisted', true, `score=${baselineScore}%`);

    // ================= MODULE 2: AI Career Guidance =================
    const guidance = await apiReq('/ai/career-guidance', {
      method: 'POST',
      headers: authHeaders,
    });
    assert.strictEqual(guidance.status, 200);
    assert.strictEqual(guidance.data.recommendations.length, 3);
    assert.ok(guidance.data.recommendations[0].role);
    assert.ok(typeof guidance.data.recommendations[0].matchPercentage === 'number');
    record(
      'Module 2: AI Career Guidance',
      'POST /api/ai/career-guidance returned 3 paths',
      true,
      `isFallback=${guidance.data.isFallback}`
    );

    // ================= MODULE 3: AI Skill Gap Analysis =================
    const skillGap = await apiReq('/ai/skill-gap', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        targetRole: 'Full Stack Developer',
        jobDescription: 'Looking for React, Node.js, TypeScript, Docker, and MongoDB.',
      }),
    });
    assert.strictEqual(skillGap.status, 200);
    assert.ok(typeof skillGap.data.analysis.matchPercentage === 'number');
    assert.ok(Array.isArray(skillGap.data.analysis.matchedSkills));
    assert.ok(Array.isArray(skillGap.data.analysis.missingCompetencies));
    record(
      'Module 3: AI Skill Gap',
      'POST /api/ai/skill-gap matched vs missing',
      true,
      `match=${skillGap.data.analysis.matchPercentage}%`
    );

    // ================= MODULE 4: Adaptive Career Roadmap =================
    const genRoadmap = await apiReq('/roadmap/generate', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ targetRole: 'Full Stack Developer' }),
    });
    assert.strictEqual(genRoadmap.status, 201);
    const roadmap = genRoadmap.data.roadmap;
    assert.ok(roadmap._id);
    assert.ok(roadmap.phases.length > 0);
    assert.strictEqual(roadmap.completionPercentage, 0);

    const firstMilestone = roadmap.phases[0].milestones[0];
    const toggleRes = await apiReq(
      `/roadmap/${roadmap._id}/milestone/${firstMilestone._id}`,
      {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ completed: true }),
      }
    );
    assert.strictEqual(toggleRes.status, 200);
    assert.ok(toggleRes.data.roadmap.completionPercentage > 0);
    const roadmapProgress = toggleRes.data.roadmap.completionPercentage;
    record(
      'Module 4: Adaptive Roadmap',
      'Generate roadmap + milestone toggle recalculates %',
      true,
      `completion=${roadmapProgress}%`
    );

    // ================= MODULE 5: Personalized Placement Preparation =================
    const questionCount = await Question.countDocuments();
    assert.ok(questionCount > 0, 'Question bank must be seeded before testing practice filters');

    for (const type of ['aptitude', 'technical', 'coding', 'hr']) {
      const res = await apiReq(`/practice/questions?type=${type}`, { headers: authHeaders });
      assert.strictEqual(res.status, 200);
      assert.ok(res.data.questions.length > 0, `Expected ${type} questions`);
    }

    const tcsApt = await apiReq('/practice/questions?type=aptitude&company=TCS', {
      headers: authHeaders,
    });
    assert.strictEqual(tcsApt.status, 200);
    assert.ok(tcsApt.data.questions.length > 0);
    assert.ok(tcsApt.data.questions.every((q) => q.company === 'TCS'));

    const aptAnswers = {};
    tcsApt.data.questions.forEach((q) => {
      aptAnswers[q._id] = 1;
    });
    const submitApt = await apiReq('/practice/submit', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        mode: 'aptitude',
        company: 'TCS',
        answers: aptAnswers,
        durationSeconds: 45,
      }),
    });
    assert.strictEqual(submitApt.status, 201);
    assert.ok(typeof submitApt.data.scorePercentage === 'number');

    const codingQs = await apiReq('/practice/questions?type=coding', { headers: authHeaders });
    const firstCoding = codingQs.data.questions[0];
    const codeCheck = await apiReq('/practice/coding/check', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        questionId: firstCoding._id,
        language: 'javascript',
        code: firstCoding.starterCode.javascript,
        submitAttempt: true,
      }),
    });
    assert.strictEqual(codeCheck.status, 200);
    assert.strictEqual(codeCheck.data.passed, true);

    const pracHist = await apiReq('/practice/history', { headers: authHeaders });
    assert.strictEqual(pracHist.status, 200);
    assert.strictEqual(pracHist.data.attempts.length, 2);
    record(
      'Module 5: Placement Prep',
      'Filters (Aptitude/Tech/Coding/HR/Company), MCQ submit, & JS coding runner',
      true
    );

    // ================= MODULE 6: AI Mock Interview =================
    const startInt = await apiReq('/interview/start', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        targetRole: 'Full Stack Developer',
        difficulty: 'Entry-Level',
      }),
    });
    assert.strictEqual(startInt.status, 201);
    const interview = startInt.data.interview;
    assert.strictEqual(interview.questions.length, 5);

    let lastEvalData = null;
    for (const q of interview.questions) {
      const ansRes = await apiReq(`/interview/${interview._id}/answer`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          questionIndex: q.index,
          userAnswer:
            'In production React and Node.js applications, I separate concerns into modular services, validate inputs, use JWT with expiration, optimize queries with indexes, and measure latency improvements.',
        }),
      });
      assert.strictEqual(ansRes.status, 200);
      assert.ok(ansRes.data.evaluation.score >= 1 && ansRes.data.evaluation.score <= 10);
      assert.ok(ansRes.data.evaluation.fluencyCheck);
      assert.ok(ansRes.data.evaluation.feedback);
      lastEvalData = ansRes.data.interview;
    }
    assert.strictEqual(lastEvalData.status, 'completed');
    assert.ok(lastEvalData.overallScore > 0);
    record(
      'Module 6: AI Mock Interview',
      '5-question sequential flow, scoring (0-10), & completion summary',
      true,
      `overall=${lastEvalData.overallScore}/10`
    );

    // ================= MODULE 7: AI Resume & Job Matching =================
    const textResumeRes = await apiReq('/resume/analyze', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        targetRole: 'Full Stack Developer',
        jobDescription: 'React, Node.js, MongoDB, Docker, TypeScript',
        resumeText:
          'B.Tech CSE graduate skilled in JavaScript, React, Node.js, Express.js, MongoDB, SQL, Git. Built REST APIs improving query latency by 35%.',
      }),
    });
    assert.strictEqual(textResumeRes.status, 201);
    assert.ok(
      textResumeRes.data.analysis.atsScore >= 0 &&
        textResumeRes.data.analysis.atsScore <= 100
    );

    // Test real PDF upload via FormData + pdf-parse
    const pdfBuffer = createSamplePdfBuffer(
      'Alex Test Resume B.Tech Computer Science Skills: JavaScript React Node.js Express MongoDB SQL Git Docker. Developed full stack web app reducing latency by 40%.'
    );
    const formData = new FormData();
    formData.append('targetRole', 'Full Stack Developer');
    formData.append('jobDescription', 'React, Node.js, MongoDB, Docker');
    formData.append(
      'resumePdf',
      new Blob([pdfBuffer], { type: 'application/pdf' }),
      'sample_resume.pdf'
    );

    const pdfUploadRes = await fetch(`${BASE}/resume/analyze`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: formData,
    });
    const pdfData = await pdfUploadRes.json();
    assert.strictEqual(pdfUploadRes.status, 201);
    assert.strictEqual(pdfData.analysis.fileName, 'sample_resume.pdf');
    assert.ok(pdfData.extractedPreview.includes('JavaScript'));
    assert.ok(pdfData.analysis.atsScore >= 0 && pdfData.analysis.atsScore <= 100);
    record(
      'Module 7: Resume & Job Match',
      'Text & PDF (pdf-parse) upload + ATS score generation',
      true,
      `pdfAtsScore=${pdfData.analysis.atsScore}%`
    );

    // ================= MODULE 8: Placement Readiness & Admin Cohort Analytics =================
    const dashRes = await apiReq('/analytics/dashboard', { headers: authHeaders });
    assert.strictEqual(dashRes.status, 200);
    const c = dashRes.data.components;
    const expectedIndex = Math.round(
      c.assessmentScore * 0.15 +
        c.roadmapProgress * 0.25 +
        c.practiceAvg * 0.25 +
        c.interviewScore * 0.2 +
        c.resumeMatchScore * 0.15
    );
    assert.strictEqual(dashRes.data.readinessIndex, expectedIndex);

    const readyAliasRes = await apiReq('/analytics/readiness', { headers: authHeaders });
    assert.strictEqual(readyAliasRes.status, 200);
    assert.strictEqual(readyAliasRes.data.readinessIndex, expectedIndex);

    // Student blocked from admin endpoints
    const studentAdminTry = await apiReq('/analytics/admin/cohort', {
      headers: authHeaders,
    });
    assert.strictEqual(studentAdminTry.status, 403);

    const studentQBankTry = await apiReq('/practice/admin/questions', {
      headers: authHeaders,
    });
    assert.strictEqual(studentQBankTry.status, 403);

    // Admin allowed on cohort endpoint & question bank management
    const adminHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };
    const adminCohortRes = await apiReq('/analytics/admin/cohort', {
      headers: adminHeaders,
    });
    assert.strictEqual(adminCohortRes.status, 200);
    assert.ok(adminCohortRes.data.totalStudents >= 1);
    assert.ok(
      adminCohortRes.data.students.some((s) => s.email === studentEmail)
    );

    const qBankList = await apiReq('/practice/admin/questions', { headers: adminHeaders });
    assert.strictEqual(qBankList.status, 200);
    assert.ok(qBankList.data.questions.length > 0);

    const createdQ = await apiReq('/practice/admin/questions', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        type: 'aptitude',
        category: 'Quantitative',
        company: 'TCS',
        difficulty: 'Easy',
        title: 'E2E Temp Question',
        prompt: 'What is 15% of 200?',
        options: ['20', '25', '30', '35'],
        correctOptionIndex: 2,
        explanation: '0.15 * 200 = 30',
      }),
    });
    assert.strictEqual(createdQ.status, 201);
    const delQ = await apiReq(`/practice/admin/questions/${createdQ.data.question._id}`, {
      method: 'DELETE',
      headers: adminHeaders,
    });
    assert.strictEqual(delQ.status, 200);

    record(
      'Module 8: Readiness & Cohort',
      'Composite Readiness Index + Admin RBAC Cohort & Question Bank',
      true,
      `readinessIndex=${expectedIndex}%, totalStudents=${adminCohortRes.data.totalStudents}`
    );
  } finally {
    // Cleanup temporary test data
    if (studentId) {
      await Promise.all([
        Roadmap.deleteMany({ user: studentId }),
        PracticeAttempt.deleteMany({ user: studentId }),
        MockInterview.deleteMany({ user: studentId }),
        ResumeAnalysis.deleteMany({ user: studentId }),
        User.deleteOne({ _id: studentId }),
      ]);
    }
    if (adminId) {
      await User.deleteOne({ _id: adminId });
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  }

  console.log('\n=== E2E SUMMARY ===');
  const failed = results.filter((r) => !r.passed);
  console.log(`Total Checks: ${results.length} | Passed: ${results.length - failed.length} | Failed: ${failed.length}`);
  if (failed.length > 0) process.exit(1);
}

runE2E().catch((err) => {
  console.error('E2E Test Runner Error:', err);
  process.exit(1);
});


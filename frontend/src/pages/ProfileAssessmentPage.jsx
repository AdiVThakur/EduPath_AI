import { useEffect, useState } from 'react';
import {
  Save,
  Plus,
  X,
  CheckCircle2,
  Award,
  ClipboardList,
  Sparkles,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import TargetRoleSelector from '../components/TargetRoleSelector';
import { SUGGESTED_SKILLS } from '../constants/careerOptions';

export default function ProfileAssessmentPage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    degree: 'B.Tech',
    branch: '',
    cgpa: 7.5,
    passingYear: 2026,
    targetRole: '',
    careerAspirations: '',
    skills: [],
    certifications: [],
  });
  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Baseline Quiz state
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [quizOpen, setQuizOpen] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || '',
        degree: user.degree || 'B.Tech',
        branch: user.branch || '',
        cgpa: user.cgpa ?? 7.5,
        passingYear: user.passingYear ?? 2026,
        targetRole: user.targetRole || '',
        careerAspirations: user.careerAspirations || '',
        skills: user.skills || [],
        certifications: user.certifications || [],
      });
    }
  }, [user]);

  const addTag = (field, value, setter) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const exists = form[field].some(
      (item) => item.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      setForm((prev) => ({ ...prev, [field]: [...prev[field], trimmed] }));
    }
    if (setter) setter('');
  };

  const removeTag = (field, idx) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== idx),
    }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    try {
      const { data } = await api.put('/profile', {
        ...form,
        cgpa: Number(form.cgpa),
        passingYear: Number(form.passingYear),
      });
      setUser(data.user);
      setStatusMsg('Profile saved to MongoDB successfully.');
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const startBaselineQuiz = async () => {
    setQuizOpen(true);
    setQuizResult(null);
    if (quizQuestions.length === 0) {
      try {
        const { data } = await api.get('/profile/assessment-questions');
        setQuizQuestions(data.questions || []);
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to load assessment questions');
      }
    }
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    setSubmittingQuiz(true);
    try {
      const { data } = await api.post('/profile/assessment', { answers });
      setQuizResult(data);
      setUser(data.user);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not submit assessment');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const baseline = user?.baselineAssessment;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Student Profile & Baseline Assessment</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Keep your academic details, skills, and career aspirations updated for personalized AI guidance.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="card p-6 lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Academic & Career Profile</h2>
            {statusMsg && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {statusMsg}
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                className="input-field"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
              />
            </div>
            <TargetRoleSelector
              value={form.targetRole}
              onChange={(val) => setForm((prev) => ({ ...prev, targetRole: val }))}
            />
            <div>
              <label className="block text-xs font-medium mb-1">Degree</label>
              <input
                className="input-field"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Branch / Specialization</label>
              <input
                className="input-field"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">CGPA (0–10)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                className="input-field"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Passing Year</label>
              <input
                type="number"
                className="input-field"
                value={form.passingYear}
                onChange={(e) => setForm({ ...form, passingYear: e.target.value })}
              />
            </div>
          </div>

          {/* Skills Tag Input */}
          <div>
            <label className="block text-xs font-medium mb-1.5">Current Skills</label>
            <div className="flex gap-2 mb-2">
              <input
                className="input-field"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag('skills', skillInput, setSkillInput);
                  }
                }}
                placeholder="Type a skill (e.g., React, Python, Docker) and press Add"
              />
              <button
                type="button"
                onClick={() => addTag('skills', skillInput, setSkillInput)}
                className="btn-secondary shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {form.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                >
                  {skill}
                  <button type="button" onClick={() => removeTag('skills', idx)}>
                    <X className="w-3.5 h-3.5 hover:text-rose-500" />
                  </button>
                </span>
              ))}
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Quick-Add Suggested Skills:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.map((suggested) => {
                  const alreadyAdded = form.skills.some(
                    (s) => s.toLowerCase() === suggested.toLowerCase()
                  );
                  return (
                    <button
                      key={suggested}
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => addTag('skills', suggested)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                        alreadyAdded
                          ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-300'
                      }`}
                    >
                      {alreadyAdded ? `✓ ${suggested}` : `+ ${suggested}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Certifications Tag Input */}
          <div>
            <label className="block text-xs font-medium mb-1.5">Certifications</label>
            <div className="flex gap-2 mb-2">
              <input
                className="input-field"
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag('certifications', certInput, setCertInput);
                  }
                }}
                placeholder="e.g., AWS Cloud Practitioner"
              />
              <button
                type="button"
                onClick={() => addTag('certifications', certInput, setCertInput)}
                className="btn-secondary shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.certifications.map((cert, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                >
                  <Award className="w-3 h-3" />
                  {cert}
                  <button type="button" onClick={() => removeTag('certifications', idx)}>
                    <X className="w-3.5 h-3.5 hover:text-rose-500" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Career Aspirations</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.careerAspirations}
              onChange={(e) => setForm({ ...form, careerAspirations: e.target.value })}
              placeholder="Describe your dream companies, engineering interests, or placement goals..."
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>

        {/* Baseline Skill Assessment Summary Card */}
        <div className="card p-6 space-y-5 h-fit">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-semibold">Baseline Assessment</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                10-Question Placement Readiness Diagnostic
              </p>
            </div>
          </div>

          {baseline?.completed ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-center">
                <p className="text-xs uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-300">
                  Current Baseline Score
                </p>
                <p className="text-4xl font-extrabold text-indigo-700 dark:text-indigo-200 mt-1">
                  {baseline.score}%
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                {[
                  { label: 'CS Fundamentals', val: baseline.breakdown?.fundamentals ?? 0 },
                  { label: 'Problem Solving', val: baseline.breakdown?.problemSolving ?? 0 },
                  { label: 'System Design', val: baseline.breakdown?.systemDesign ?? 0 },
                  { label: 'Communication', val: baseline.breakdown?.communication ?? 0 },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between font-medium">
                      <span>{item.label}</span>
                      <span>{item.val}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${item.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              Complete the initial 10-question assessment to benchmark your CS fundamentals and boost your Readiness Index.
            </div>
          )}

          <button onClick={startBaselineQuiz} className="btn-primary w-full">
            <Sparkles className="w-4 h-4" />
            <span>{baseline?.completed ? 'Retake Baseline Quiz' : 'Start Baseline Quiz'}</span>
          </button>
        </div>
      </div>

      {/* Baseline Quiz Modal / Section */}
      {quizOpen && (
        <div className="card p-6 space-y-5 border-indigo-300 dark:border-indigo-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">Baseline Skill Assessment Quiz</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Answer all 10 diagnostic questions across Fundamentals, Problem Solving, System Design, and Communication.
              </p>
            </div>
            <button onClick={() => setQuizOpen(false)} className="btn-secondary text-xs">
              Close
            </button>
          </div>

          {quizResult ? (
            <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  Assessment Completed! Score: {quizResult.score}% ({quizResult.totalCorrect}/{quizResult.totalQuestions} correct)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Your domain breakdown and Placement Readiness Index have been updated.
              </p>
            </div>
          ) : (
            <form onSubmit={handleQuizSubmit} className="space-y-5">
              {quizQuestions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {idx + 1}. {q.question}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 capitalize shrink-0">
                      {q.domain}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => (
                      <label
                        key={optIdx}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                          answers[q.id] === optIdx
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 font-medium'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id] === optIdx}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          required
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <button type="submit" disabled={submittingQuiz} className="btn-primary">
                {submittingQuiz ? 'Evaluating...' : 'Submit Baseline Assessment'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}


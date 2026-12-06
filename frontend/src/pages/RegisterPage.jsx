import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TargetRoleSelector from '../components/TargetRoleSelector';
import { SUGGESTED_SKILLS } from '../constants/careerOptions';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    degree: 'B.Tech',
    branch: 'Computer Science & Engineering',
    cgpa: '8.0',
    passingYear: '2026',
    targetRole: 'Full Stack Developer',
    skillsText: 'JavaScript, React, Node.js, SQL',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const skills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        degree: form.degree,
        branch: form.branch,
        cgpa: Number(form.cgpa),
        passingYear: Number(form.passingYear),
        targetRole: form.targetRole,
        skills,
      });
      navigate('/profile');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <div className="card w-full max-w-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="EduPath AI Logo"
              className="w-10 h-10 rounded-lg object-contain shrink-0"
            />
            <div>
              <h1 className="text-xl font-bold">Create Your EduPath AI Account</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set up your academic profile to unlock AI guidance & placement prep
              </p>
            </div>
          </div>
          <Link to="/login" className="text-sm text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
            Sign In
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name *</label>
            <input name="fullName" required value={form.fullName} onChange={handleChange} className="input-field" placeholder="e.g., Sam Jordan" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email *</label>
            <input name="email" type="email" required value={form.email} onChange={handleChange} className="input-field" placeholder="you@university.edu" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Password (min 6 chars) *</label>
            <input name="password" type="password" minLength={6} required value={form.password} onChange={handleChange} className="input-field" placeholder="••••••••" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Degree</label>
            <input name="degree" value={form.degree} onChange={handleChange} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Branch / Major</label>
            <input name="branch" value={form.branch} onChange={handleChange} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">CGPA (out of 10)</label>
            <input name="cgpa" type="number" step="0.1" min="0" max="10" value={form.cgpa} onChange={handleChange} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Passing Year</label>
            <input name="passingYear" type="number" value={form.passingYear} onChange={handleChange} className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <TargetRoleSelector
              value={form.targetRole}
              onChange={(val) => setForm((prev) => ({ ...prev, targetRole: val }))}
            />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-xs font-medium mb-1">Current Skills (comma-separated or click suggestions)</label>
            <input name="skillsText" value={form.skillsText} onChange={handleChange} className="input-field" placeholder="Python, React, SQL, Data Structures" />
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.slice(0, 12).map((suggested) => {
                const currentList = form.skillsText
                  .split(',')
                  .map((s) => s.trim().toLowerCase())
                  .filter(Boolean);
                const alreadyAdded = currentList.includes(suggested.toLowerCase());
                return (
                  <button
                    key={suggested}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        skillsText: prev.skillsText.trim()
                          ? `${prev.skillsText.trim().replace(/,$/, '')}, ${suggested}`
                          : suggested,
                      }))
                    }
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                      alreadyAdded
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-60'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                    }`}
                  >
                    {alreadyAdded ? `✓ ${suggested}` : `+ ${suggested}`}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2 pt-2">
            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              <span>{loading ? 'Creating Account...' : 'Create Account & Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


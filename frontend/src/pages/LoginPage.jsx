import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="EduPath AI Logo"
            className="w-10 h-10 rounded-lg object-contain shrink-0"
          />
          <span className="text-xl font-bold tracking-tight">EduPath AI</span>
        </div>

        <div className="space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Placement Readiness Platform</span>
          </div>
          <h1 className="text-4xl font-bold leading-tight">
            Bridge Your Skill Gaps & Accelerate Campus Placement
          </h1>
          <p className="text-indigo-100 text-sm leading-relaxed">
            Discover optimal career paths, build adaptive learning roadmaps, practice company-wise aptitude & coding challenges, run AI mock interviews, and track your Placement Readiness Index in real time.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 text-xs text-indigo-100">
          <div className="p-3 rounded-xl bg-white/10">
            <p className="font-bold text-white text-lg">8 Modules</p>
            <p>End-to-End Prep</p>
          </div>
          <div className="p-3 rounded-xl bg-white/10">
            <p className="font-bold text-white text-lg">Smart AI Engine</p>
            <p>Personalized Insights</p>
          </div>
          <div className="p-3 rounded-xl bg-white/10">
            <p className="font-bold text-white text-lg">0–100%</p>
            <p>Readiness Index</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="EduPath AI Logo"
              className="w-9 h-9 rounded-lg object-contain shrink-0"
            />
            <span className="text-lg font-bold">EduPath AI</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Sign in to access your career roadmap and readiness analytics.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            New to EduPath AI?{' '}
            <Link to="/register" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}


import { useState } from 'react';
import {
  Compass,
  Sparkles,
  TrendingUp,
  DollarSign,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CareerGuidancePage() {
  const { user, setUser, refreshUser } = useAuth();
  const [recommendations, setRecommendations] = useState(
    user?.careerGuidance?.recommendations || []
  );
  const [loading, setLoading] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState('');

  const handleAnalyze = async () => {
    setLoading(true);
    setSelectedNotice('');
    try {
      const { data } = await api.post('/ai/career-guidance');
      setRecommendations(data.recommendations || []);
      await refreshUser();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to generate career guidance');
    } finally {
      setLoading(false);
    }
  };

  const handleSetTargetRole = async (role) => {
    try {
      const { data } = await api.put('/profile', { targetRole: role });
      setUser(data.user);
      setSelectedNotice(`Target Role updated to "${role}"`);
    } catch {
      alert('Failed to update target role');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Career Guidance</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Intelligent AI analysis of your academics, CGPA ({user?.cgpa}/10), and {user?.skills?.length || 0} skills to recommend top 3 career paths.
          </p>
        </div>
        <button onClick={handleAnalyze} disabled={loading} className="btn-primary shrink-0">
          <Sparkles className="w-4 h-4" />
          <span>{loading ? 'Analyzing Profile...' : 'Generate Career Recommendations'}</span>
        </button>
      </div>

      {selectedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{selectedNotice}</span>
        </div>
      )}

      {recommendations.length === 0 ? (
        <div className="card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold">No Career Recommendations Generated Yet</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click &ldquo;Generate Career Recommendations&rdquo; above to let AI evaluate your profile and surface the top 3 career paths tailored to you.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {recommendations.map((rec, idx) => {
            const isCurrent = user?.targetRole === rec.role;
            return (
              <div
                key={idx}
                className={`card p-6 flex flex-col justify-between space-y-5 ${
                  idx === 0 ? 'ring-2 ring-indigo-500/40' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      #{idx + 1} Recommended Path
                    </span>
                    <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                      {rec.matchPercentage}% Match
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold">{rec.role}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {rec.description}
                    </p>
                  </div>

                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 rounded-full"
                      style={{ width: `${rec.matchPercentage}%` }}
                    />
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-start gap-2">
                      <DollarSign className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Salary Outlook: </span>
                        <span className="text-slate-600 dark:text-slate-300">{rec.salaryRange}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <TrendingUp className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Market Demand: </span>
                        <span className="text-slate-600 dark:text-slate-300">{rec.demandOutlook}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Your Aligned Strengths
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(rec.keyStrengths || []).map((s, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Recommended Growth Areas
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(rec.growthAreas || []).map((g, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleSetTargetRole(rec.role)}
                  disabled={isCurrent}
                  className={isCurrent ? 'btn-secondary w-full' : 'btn-primary w-full'}
                >
                  <span>{isCurrent ? 'Current Target Role' : 'Set as Target Role'}</span>
                  {!isCurrent && <ArrowUpRight className="w-4 h-4" />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


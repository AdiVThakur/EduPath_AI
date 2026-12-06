import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitCompareArrows,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import TargetRoleSelector from '../components/TargetRoleSelector';

export default function SkillGapPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [jobDescription, setJobDescription] = useState(
    user?.skillGapAnalysis?.jobDescription || ''
  );
  const [analysis, setAnalysis] = useState(
    user?.skillGapAnalysis?.analyzedAt ? user.skillGapAnalysis : null
  );
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/ai/skill-gap', {
        targetRole,
        jobDescription,
      });
      setAnalysis(data.analysis);
      await refreshUser();
    } catch (err) {
      alert(err.response?.data?.message || 'Skill gap analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const priorityBadge = (priority) => {
    const p = String(priority || 'Medium').toLowerCase();
    if (p === 'high') return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
    if (p === 'low') return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Skill Gap Analysis</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Compare your current skills ({(user?.skills || []).join(', ') || 'None added yet'}) against real-world industry requirements or a specific Job Description.
        </p>
      </div>

      <form onSubmit={handleAnalyze} className="card p-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <TargetRoleSelector
            value={targetRole}
            onChange={setTargetRole}
            required
          />
          <div>
            <label className="block text-xs font-medium mb-1">Your Current Profile Skills</label>
            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-300 min-h-[42px] flex flex-wrap gap-1.5">
              {(user?.skills || []).length > 0 ? (
                user.skills.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    {s}
                  </span>
                ))
              ) : (
                <span>No skills added yet — update your Profile first for accurate matching.</span>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">
            Paste Job Description (Optional — leave blank for standard industry benchmark)
          </label>
          <textarea
            rows={4}
            className="input-field"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste a company job description here to extract exact required competencies..."
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          <GitCompareArrows className="w-4 h-4" />
          <span>{loading ? 'Comparing Competencies...' : 'Run Skill Gap Analysis'}</span>
        </button>
      </form>

      {analysis && (
        <div className="space-y-6">
          <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">Role Alignment: {analysis.targetRole}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  {analysis.matchPercentage}% Matched
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{analysis.summary}</p>
            </div>

            <button
              onClick={() => navigate('/roadmap')}
              className="btn-primary shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Build Roadmap for Gaps</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Matched Skills */}
            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="font-bold">Matched Skills ({analysis.matchedSkills?.length || 0})</h3>
              </div>
              <div className="space-y-2.5">
                {(analysis.matchedSkills || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No direct matches detected yet.</p>
                ) : (
                  analysis.matchedSkills.map((item, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900"
                    >
                      <p className="font-semibold text-sm text-emerald-800 dark:text-emerald-200">
                        {item.skill}
                      </p>
                      <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80 mt-0.5">
                        {item.proficiencyNote}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Missing Competencies */}
            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-bold">
                  Missing Competencies ({analysis.missingCompetencies?.length || 0})
                </h3>
              </div>
              <div className="space-y-2.5">
                {(analysis.missingCompetencies || []).map((gap, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{gap.skill}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${priorityBadge(gap.priority)}`}>
                        {gap.priority} Priority
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{gap.reason}</p>
                    <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                      Focus: {gap.recommendedFocus}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


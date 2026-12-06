import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Map,
  Sparkles,
  CheckSquare,
  Square,
  ExternalLink,
  Calendar,
  Target,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import TargetRoleSelector from '../components/TargetRoleSelector';

export default function RoadmapPage() {
  const { user } = useAuth();
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (user?.targetRole) {
      setTargetRole(user.targetRole);
    }
  }, [user?.targetRole]);

  const fetchRoadmap = async () => {
    try {
      const { data } = await api.get('/roadmap');
      setRoadmap(data.roadmap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoadmap();
  }, []);

  const handleGenerate = async (e) => {
    if (e) e.preventDefault();
    setGenerating(true);
    try {
      const { data } = await api.post('/roadmap/generate', {
        targetRole: targetRole || user?.targetRole || 'Full Stack Developer',
      });
      setRoadmap(data.roadmap);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to generate roadmap');
    } finally {
      setGenerating(false);
    }
  };

  const toggleMilestone = async (milestoneId, currentVal) => {
    if (!roadmap) return;
    setTogglingId(milestoneId);
    try {
      const { data } = await api.patch(
        `/roadmap/${roadmap._id}/milestone/${milestoneId}`,
        { completed: !currentVal }
      );
      setRoadmap(data.roadmap);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update milestone');
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading your roadmap...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Adaptive Career Roadmap</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Check off milestones as you learn to dynamically update your Placement Readiness Index in MongoDB.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="card p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <TargetRoleSelector
          label="Roadmap Target Role"
          value={targetRole}
          onChange={setTargetRole}
          required
          className="flex-1"
        />
        <button type="submit" disabled={generating} className="btn-primary shrink-0 h-[42px]">
          <Sparkles className="w-4 h-4" />
          <span>{generating ? 'Generating Plan...' : roadmap ? 'Regenerate AI Roadmap' : 'Generate AI Roadmap'}</span>
        </button>
      </form>

      {!roadmap ? (
        <div className="card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mx-auto">
            <Map className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold">Create Your Time-Phased Learning Roadmap</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click &ldquo;Generate AI Roadmap&rdquo; to turn your target role ({user?.targetRole || 'Full Stack Developer'}) and skill gaps into actionable weekly milestones.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Roadmap Progress Overview */}
          <div className="card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Target className="w-4 h-4" />
                  <span>{roadmap.targetRole}</span>
                  <span>•</span>
                  <Calendar className="w-4 h-4" />
                  <span>{roadmap.estimatedWeeks} Weeks</span>
                </div>
                <h2 className="text-xl font-bold mt-1">{roadmap.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{roadmap.overview}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <span className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {roadmap.completionPercentage}%
                </span>
                <p className="text-xs text-slate-500 dark:text-slate-400">Completed</p>
              </div>
            </div>

            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-500 transition-all duration-300"
                style={{ width: `${roadmap.completionPercentage}%` }}
              />
            </div>
          </div>

          {/* Phases */}
          <div className="space-y-5">
            {(roadmap.phases || []).map((phase) => (
              <div key={phase._id || phase.phaseNumber} className="card p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-lg font-bold">{phase.title}</h3>
                    <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {phase.duration}
                    </span>
                  </div>
                </div>

                {phase.weeklyGoals?.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Weekly Goals
                    </p>
                    <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1">
                      {phase.weeklyGoals.map((goal, gi) => (
                        <li key={gi}>{goal}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-3">
                  {(phase.milestones || []).map((milestone) => (
                    <div
                      key={milestone._id}
                      className={`p-4 rounded-xl border transition ${
                        milestone.completed
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          disabled={togglingId === milestone._id}
                          onClick={() => toggleMilestone(milestone._id, milestone.completed)}
                          className="mt-0.5 text-indigo-600 dark:text-indigo-400 hover:scale-105 transition-transform"
                          aria-label={`Toggle milestone ${milestone.title}`}
                        >
                          {milestone.completed ? (
                            <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>

                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4
                              className={`font-semibold text-sm ${
                                milestone.completed ? 'line-through text-slate-400' : ''
                              }`}
                            >
                              {milestone.title}
                            </h4>
                            {milestone.completed && (
                              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                Done
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {milestone.description}
                          </p>

                          {milestone.topics?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {milestone.topics.map((t, ti) => (
                                <span
                                  key={ti}
                                  className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}

                          {milestone.resources?.length > 0 && (
                            <div className="flex flex-wrap gap-3 pt-1">
                              {milestone.resources.map((res, ri) =>
                                res.url?.startsWith('/') ? (
                                  <Link
                                    key={ri}
                                    to={res.url}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                                  >
                                    <span>{res.title}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                ) : (
                                  <a
                                    key={ri}
                                    href={res.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                                  >
                                    <span>
                                      {res.title} ({res.type})
                                    </span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


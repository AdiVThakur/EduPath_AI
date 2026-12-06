import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import {
  Trophy,
  Target,
  Map,
  ClipboardCheck,
  Mic,
  FileSearch,
  ArrowRight,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReadiness = async () => {
      try {
        const { data } = await api.get('/analytics/readiness');
        setMetrics(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReadiness();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Computing Placement Readiness Index...</div>;
  }

  const index = metrics?.readinessIndex ?? 0;
  const comp = metrics?.components ?? {};

  const tierInfo =
    index >= 75
      ? { label: 'Placement Ready', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/50' }
      : index >= 50
      ? { label: 'On Track', color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/50' }
      : { label: 'Building Foundation', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/50' };

  const statCards = [
    { label: 'Baseline Quiz (15%)', value: `${comp.assessmentScore || 0}%`, icon: Target, to: '/profile' },
    { label: 'Roadmap Progress (25%)', value: `${comp.roadmapProgress || 0}%`, icon: Map, to: '/roadmap' },
    { label: 'Practice Avg (25%)', value: `${comp.practiceAvg || 0}%`, icon: ClipboardCheck, to: '/placement-prep' },
    { label: 'Mock Interview (20%)', value: `${comp.interviewScore || 0}%`, icon: Mic, to: '/mock-interview' },
    { label: 'Resume ATS (15%)', value: `${comp.resumeMatchScore || 0}%`, icon: FileSearch, to: '/resume-match' },
  ];

  const checklist = [
    { done: (comp.assessmentScore || 0) > 0, label: 'Complete Baseline Skill Assessment Quiz', to: '/profile' },
    { done: metrics?.counts?.hasSkillGap, label: 'Run AI Skill Gap Analysis for Target Role', to: '/skill-gap' },
    { done: metrics?.counts?.hasRoadmap, label: 'Generate & Track Adaptive Learning Roadmap', to: '/roadmap' },
    { done: (metrics?.counts?.practiceAttempts || 0) > 0, label: 'Complete Placement Practice Tests', to: '/placement-prep' },
    { done: (metrics?.counts?.completedInterviews || 0) > 0, label: 'Finish a 5-Question AI Mock Interview', to: '/mock-interview' },
    { done: (metrics?.counts?.resumeScans || 0) > 0, label: 'Scan Resume for ATS Job Match Score', to: '/resume-match' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Readiness Banner */}
      <div className="card p-6 sm:p-8 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white border-0 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <Trophy className="w-3.5 h-3.5" />
            <span>Composite Placement Readiness Index</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Welcome back, {user?.fullName}
          </h1>
          <p className="text-sm text-indigo-100">
            Target Role: <strong>{user?.targetRole || 'Not Set'}</strong> • {user?.degree} in {user?.branch} (CGPA: {user?.cgpa})
          </p>
        </div>

        <div className="flex items-center gap-5 bg-white/10 backdrop-blur rounded-2xl p-5 shrink-0">
          <div>
            <p className="text-xs uppercase tracking-wider text-indigo-100 font-semibold">
              Readiness Score
            </p>
            <p className="text-5xl font-extrabold mt-1">{index}%</p>
          </div>
          <div className={`px-3 py-1.5 rounded-xl text-xs font-bold ${tierInfo.bg} ${tierInfo.color}`}>
            {tierInfo.label}
          </div>
        </div>
      </div>

      {/* Component Score Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="card p-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition space-y-2"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="w-4 h-4 text-indigo-500" />
              </div>
              <p className="text-2xl font-bold">{card.value}</p>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold">Skill & Readiness Balance (Radar)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={metrics?.radarData || []}>
                <PolarGrid stroke="#94a3b8" strokeOpacity={0.3} />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#64748b' }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name="Readiness %"
                  dataKey="score"
                  stroke="#4f46e5"
                  fill="#6366f1"
                  fillOpacity={0.45}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold">Placement Practice by Category</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics?.practiceByMode || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="score" name="Avg Score %" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Trend Chart + Readiness Checklist */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="card p-6 lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold">Recent Practice Score Trend</h2>
          {(metrics?.recentTrend || []).length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-sm text-slate-500 gap-2">
              <p>Complete an Aptitude, Technical, or Coding practice session to see your trend.</p>
              <Link to="/placement-prep" className="btn-primary text-xs">
                Go to Placement Prep
              </Link>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={metrics.recentTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-6 lg:col-span-5 space-y-4">
          <h2 className="text-base font-bold">Placement Readiness Checklist</h2>
          <div className="space-y-2.5">
            {checklist.map((item, idx) => (
              <Link
                key={idx}
                to={item.to}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={item.done ? 'line-through text-slate-400' : 'font-medium'}>
                    {item.label}
                  </span>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


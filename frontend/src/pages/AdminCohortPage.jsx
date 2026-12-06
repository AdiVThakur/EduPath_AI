import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Users, Trophy, AlertTriangle, TrendingUp, ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../api/client';

const TIER_COLORS = ['#10b981', '#6366f1', '#f59e0b'];

export default function AdminCohortPage() {
  const [cohort, setCohort] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCohort = async () => {
      try {
        const { data } = await api.get('/analytics/admin/cohort');
        setCohort(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadCohort();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading cohort readiness analytics...</div>;
  }

  if (!cohort) {
    return <div className="p-8 text-center text-sm text-rose-500">Unable to load cohort data.</div>;
  }

  const pieData = [
    { name: 'Placement Ready (75%+)', value: cohort.tiers.ready },
    { name: 'On Track (50-74%)', value: cohort.tiers.onTrack },
    { name: 'Needs Attention (<50%)', value: cohort.tiers.needsAttention },
  ];

  const atRiskStudents = (cohort.students || []).filter(
    (s) => s.readinessIndex < 50
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">T&P Cohort Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Overview of campus placement readiness, department performance, and students needing intervention.
          </p>
        </div>
        <Link to="/admin/students" className="btn-secondary shrink-0">
          <span>Open Student Directory</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Cohort KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Students</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-3xl font-extrabold">{cohort.totalStudents}</p>
        </div>
        <div className="card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Cohort Avg Readiness</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {cohort.avgReadiness}%
          </p>
        </div>
        <div className="card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Placement Ready (≥75%)</span>
            <Trophy className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {cohort.tiers.ready}
          </p>
        </div>
        <div className="card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>At-Risk (&lt;50%)</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">
            {cohort.tiers.needsAttention}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold">Department / Branch Breakdown</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohort.branchBreakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="branch" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="avgReadiness" name="Avg Readiness %" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h2 className="text-base font-bold">Readiness Tier Distribution</h2>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={TIER_COLORS[idx % TIER_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* At-Risk Students List */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold">At-Risk Students Requiring Attention (&lt;50% Readiness)</h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
            {atRiskStudents.length} Students
          </span>
        </div>

        {atRiskStudents.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>No at-risk students right now. All registered students are at 50% or higher readiness.</span>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {atRiskStudents.map((s) => (
              <div
                key={s._id}
                className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{s.fullName}</p>
                    <p className="text-xs text-slate-500">{s.branch} • CGPA {s.cgpa}</p>
                  </div>
                  <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    {s.readinessIndex}%
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Target: {s.targetRole || 'Not set'}
                </p>
                <div className="grid grid-cols-5 gap-1 text-[10px] text-center pt-1">
                  <div className="p-1 rounded bg-white/80 dark:bg-slate-900/80">
                    <p className="text-slate-400">Quiz</p>
                    <p className="font-bold">{s.components.assessmentScore}%</p>
                  </div>
                  <div className="p-1 rounded bg-white/80 dark:bg-slate-900/80">
                    <p className="text-slate-400">Map</p>
                    <p className="font-bold">{s.components.roadmapProgress}%</p>
                  </div>
                  <div className="p-1 rounded bg-white/80 dark:bg-slate-900/80">
                    <p className="text-slate-400">Prep</p>
                    <p className="font-bold">{s.components.practiceAvg}%</p>
                  </div>
                  <div className="p-1 rounded bg-white/80 dark:bg-slate-900/80">
                    <p className="text-slate-400">Mock</p>
                    <p className="font-bold">{s.components.interviewScore}%</p>
                  </div>
                  <div className="p-1 rounded bg-white/80 dark:bg-slate-900/80">
                    <p className="text-slate-400">ATS</p>
                    <p className="font-bold">{s.components.resumeMatchScore}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

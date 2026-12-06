import { useEffect, useState } from 'react';
import { Search, Users } from 'lucide-react';
import api from '../api/client';

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('All');
  const [tierFilter, setTierFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStudents = async () => {
      try {
        const { data } = await api.get('/analytics/admin/cohort');
        setStudents(data.students || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadStudents();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading student directory...</div>;
  }

  const branches = ['All', ...Array.from(new Set(students.map((s) => s.branch).filter(Boolean)))];

  const filtered = students.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      (s.targetRole || '').toLowerCase().includes(search.toLowerCase());
    const matchesBranch = branchFilter === 'All' || s.branch === branchFilter;
    const matchesTier =
      tierFilter === 'All' ||
      (tierFilter === 'ready' && s.readinessIndex >= 75) ||
      (tierFilter === 'ontrack' && s.readinessIndex >= 50 && s.readinessIndex < 75) ||
      (tierFilter === 'atrisk' && s.readinessIndex < 50);

    return matchesSearch && matchesBranch && matchesTier;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Student Directory</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search and filter registered students by department, target role, CGPA, and placement readiness score.
        </p>
      </div>

      <div className="card p-6 space-y-5">
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              className="input-field pl-9"
              placeholder="Search name, email, or target role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input-field"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            aria-label="Filter by branch"
          >
            {branches.map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All Branches' : b}
              </option>
            ))}
          </select>
          <select
            className="input-field"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filter by readiness tier"
          >
            <option value="All">All Readiness Tiers</option>
            <option value="ready">Placement Ready (≥75%)</option>
            <option value="ontrack">On Track (50–74%)</option>
            <option value="atrisk">At-Risk (&lt;50%)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Users className="w-4 h-4 text-indigo-500" />
          <span>Showing {filtered.length} of {students.length} students</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 pr-4">Student</th>
                <th className="py-3 pr-4">Branch & CGPA</th>
                <th className="py-3 pr-4">Target Role</th>
                <th className="py-3 pr-4">Quiz</th>
                <th className="py-3 pr-4">Roadmap</th>
                <th className="py-3 pr-4">Practice</th>
                <th className="py-3 pr-4">Interview</th>
                <th className="py-3 pr-4">Resume</th>
                <th className="py-3">Readiness Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-sm text-slate-500">
                    No matching students found.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <p>{s.branch}</p>
                      <p className="text-slate-500">CGPA: {s.cgpa} • Class of {s.passingYear}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs">{s.targetRole}</td>
                    <td className="py-3 pr-4 text-xs">{s.components.assessmentScore}%</td>
                    <td className="py-3 pr-4 text-xs">{s.components.roadmapProgress}%</td>
                    <td className="py-3 pr-4 text-xs">{s.components.practiceAvg}%</td>
                    <td className="py-3 pr-4 text-xs">{s.components.interviewScore}%</td>
                    <td className="py-3 pr-4 text-xs">{s.components.resumeMatchScore}%</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              s.readinessIndex >= 75
                                ? 'bg-emerald-500'
                                : s.readinessIndex >= 50
                                ? 'bg-indigo-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${s.readinessIndex}%` }}
                          />
                        </div>
                        <span className="font-bold text-xs">{s.readinessIndex}%</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


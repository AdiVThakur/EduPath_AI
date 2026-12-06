import { useEffect, useState } from 'react';
import {
  FileSearch,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import TargetRoleSelector from '../components/TargetRoleSelector';

export default function ResumeMatchPage() {
  const { user } = useAuth();
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    try {
      const { data } = await api.get('/resume/history');
      setHistory(data.analyses || []);
      if (!analysis && data.analyses?.length > 0) {
        setAnalysis(data.analyses[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!pdfFile && resumeText.trim().length < 30) {
      alert('Please upload a PDF resume or paste at least 30 characters of resume text.');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('targetRole', targetRole);
      formData.append('jobDescription', jobDescription);
      if (pdfFile) {
        formData.append('resumePdf', pdfFile);
      } else {
        formData.append('resumeText', resumeText);
      }

      const { data } = await api.post('/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnalysis(data.analysis);
      loadHistory();
    } catch (err) {
      alert(err.response?.data?.message || 'Resume analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Resume & Job Matching</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload a PDF resume or paste resume text to compute ATS compatibility, missing keywords, and bullet-point upgrades.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className="card p-6 lg:col-span-5 space-y-4 h-fit">
          <TargetRoleSelector
            label="Target Role *"
            value={targetRole}
            onChange={setTargetRole}
            required
          />

          <div>
            <label className="block text-xs font-medium mb-1">Upload PDF Resume (Max 5MB)</label>
            <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl cursor-pointer hover:border-indigo-500 transition bg-slate-50 dark:bg-slate-950">
              <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
              <span className="text-xs font-medium text-center">
                {pdfFile ? pdfFile.name : 'Click to select PDF resume'}
              </span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              />
            </label>
            {pdfFile && (
              <button
                type="button"
                onClick={() => setPdfFile(null)}
                className="text-xs text-rose-500 mt-1 hover:underline"
              >
                Remove selected PDF
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Or Paste Resume Text
            </label>
            <textarea
              rows={5}
              className="input-field"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume summary, skills, projects, and education..."
              disabled={Boolean(pdfFile)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Job Description (Optional)
            </label>
            <textarea
              rows={3}
              className="input-field"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target job requirements for exact keyword matching..."
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Scanning Resume...' : 'Analyze ATS Compatibility'}</span>
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-5">
          {!analysis ? (
            <div className="card p-10 text-center space-y-3">
              <FileSearch className="w-10 h-10 text-indigo-500 mx-auto" />
              <h2 className="text-lg font-semibold">Ready for ATS Resume Scan</h2>
              <p className="text-sm text-slate-500">
                Submit your PDF or resume text on the left to view your ATS match score and actionable edits.
              </p>
            </div>
          ) : (
            <div className="card p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs text-slate-500">{analysis.fileName}</span>
                  <h2 className="text-xl font-bold">{analysis.targetRole}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {analysis.summary}
                  </p>
                </div>
                <div className="px-5 py-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-center shrink-0">
                  <p className="text-[11px] uppercase font-semibold text-indigo-600 dark:text-indigo-300">
                    ATS Match Score
                  </p>
                  <p className="text-3xl font-extrabold text-indigo-700 dark:text-indigo-200">
                    {analysis.atsScore}%
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Matched Keywords ({analysis.matchedKeywords?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(analysis.matchedKeywords || []).map((kw, i) => (
                      <span
                        key={i}
                        className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    Missing Keywords ({analysis.missingKeywords?.length || 0})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(analysis.missingKeywords || []).map((kw, i) => (
                      <span
                        key={i}
                        className="text-xs px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {analysis.sectionFeedback?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold">Section-by-Section Review</h3>
                  <div className="space-y-2">
                    {analysis.sectionFeedback.map((sec, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold">{sec.section}: </span>
                          <span className="text-slate-600 dark:text-slate-300">{sec.comment}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-medium shrink-0 w-fit">
                          {sec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-bold">Bullet-Point Improvement Suggestions</h3>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {(analysis.suggestions || []).map((sug, i) => (
                    <li key={i} className="p-2.5 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20">
                      • {sug}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {history.length > 1 && (
            <div className="card p-5 space-y-2">
              <h3 className="text-sm font-bold">Previous Resume Scans</h3>
              <div className="flex flex-wrap gap-2">
                {history.map((item) => (
                  <button
                    key={item._id}
                    onClick={() => setAnalysis(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition ${
                      analysis?._id === item._id
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 font-semibold'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {item.targetRole} ({item.atsScore}%)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


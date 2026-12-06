import { useEffect, useState } from 'react';
import {
  Clock,
  Code2,
  CheckCircle2,
  XCircle,
  Play,
  Send,
  Lightbulb,
  History,
  Building2,
} from 'lucide-react';
import api from '../api/client';

const COMPANIES = ['All', 'TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant'];
const MODES = [
  { id: 'aptitude', label: 'Aptitude Practice' },
  { id: 'technical', label: 'Technical MCQs' },
  { id: 'coding', label: 'Coding Challenges' },
  { id: 'hr', label: 'HR Interview Prep' },
  { id: 'history', label: 'Practice History' },
];

export default function PlacementPrepPage() {
  const [mode, setMode] = useState('aptitude');
  const [company, setCompany] = useState('All');
  const [questions, setQuestions] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  // MCQ Quiz state
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  // Coding state
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [codeCheckResult, setCodeCheckResult] = useState(null);
  const [checkingCode, setCheckingCode] = useState(false);

  // HR state
  const [revealedHr, setRevealedHr] = useState({});
  const [hrNotes, setHrNotes] = useState({});
  const [hrSavedMsg, setHrSavedMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    setQuizResult(null);
    setAnswers({});
    setCodeCheckResult(null);
    setHrSavedMsg('');

    try {
      if (mode === 'history') {
        const { data } = await api.get('/practice/history');
        setHistory(data.attempts || []);
      } else {
        const { data } = await api.get('/practice/questions', {
          params: { type: mode, company },
        });
        const list = data.questions || [];
        setQuestions(list);

        if (mode === 'aptitude' || mode === 'technical') {
          setTimerSeconds(list.length * 60);
          setTimerActive(list.length > 0);
        } else {
          setTimerActive(false);
        }

        if (mode === 'coding' && list.length > 0) {
          setSelectedProblem(list[0]);
          setCode(list[0].starterCode?.javascript || '');
          setLanguage('javascript');
          setShowHint(false);
        } else {
          setSelectedProblem(null);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [mode, company]);

  // Countdown timer for Aptitude & Technical MCQs
  useEffect(() => {
    if (!timerActive || quizResult) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive, quizResult]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSubmitMcq = async (e) => {
    e.preventDefault();
    if (Object.keys(answers).length === 0) {
      alert('Please answer at least one question before submitting.');
      return;
    }
    try {
      const elapsed = Math.max(0, questions.length * 60 - timerSeconds);
      const { data } = await api.post('/practice/submit', {
        mode,
        company,
        answers,
        durationSeconds: elapsed,
      });
      setQuizResult(data);
      setTimerActive(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Submission failed');
    }
  };

  const handleSelectProblem = (prob) => {
    setSelectedProblem(prob);
    setCode(prob.starterCode?.[language] || '');
    setCodeCheckResult(null);
    setShowHint(false);
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (selectedProblem) {
      setCode(selectedProblem.starterCode?.[newLang] || '');
    }
    setCodeCheckResult(null);
  };

  const handleRunCode = async (submitAttempt = false) => {
    if (!selectedProblem) return;
    setCheckingCode(true);
    try {
      const { data } = await api.post('/practice/coding/check', {
        questionId: selectedProblem._id,
        language,
        code,
        submitAttempt,
      });
      setCodeCheckResult({ ...data, submitted: submitAttempt });
    } catch (err) {
      alert(err.response?.data?.message || 'Execution failed');
    } finally {
      setCheckingCode(false);
    }
  };

  const handleMarkHrPracticed = async () => {
    const hrPayload = {};
    questions.forEach((q) => {
      if ((hrNotes[q._id] || '').trim().length > 0 || revealedHr[q._id]) {
        hrPayload[q._id] = true;
      }
    });
    if (Object.keys(hrPayload).length === 0) {
      questions.forEach((q) => {
        hrPayload[q._id] = true;
      });
    }
    try {
      const { data } = await api.post('/practice/submit', {
        mode: 'hr',
        company,
        answers: hrPayload,
      });
      setHrSavedMsg(`Saved HR practice session (${data.scorePercentage}% completed).`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save HR practice');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personalized Placement Preparation</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Practice company-wise Aptitude, Core CS Technical MCQs, Coding Challenges, and HR Behavioral questions.
          </p>
        </div>

        {mode !== 'history' && (
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-500" />
            <select
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="input-field w-44"
              aria-label="Filter by company"
            >
              {COMPANIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Companies' : c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              mode === m.id
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Loading questions...</div>
      ) : mode === 'history' ? (
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold">Recent Practice Attempts</h2>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500">No practice attempts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Company</th>
                    <th className="py-2.5 pr-4">Score</th>
                    <th className="py-2.5 pr-4">Correct</th>
                    <th className="py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((att) => (
                    <tr key={att._id}>
                      <td className="py-3 pr-4 font-medium capitalize">{att.mode}</td>
                      <td className="py-3 pr-4">{att.company}</td>
                      <td className="py-3 pr-4 font-bold text-indigo-600 dark:text-indigo-400">
                        {att.scorePercentage}%
                      </td>
                      <td className="py-3 pr-4">
                        {att.correctCount}/{att.totalQuestions}
                      </td>
                      <td className="py-3 text-xs text-slate-500">
                        {new Date(att.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (mode === 'aptitude' || mode === 'technical') ? (
        <div className="space-y-5">
          {questions.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-500">
              No questions found for {company}. Try selecting &ldquo;All Companies&rdquo; or run <code>npm run seed</code>.
            </div>
          ) : (
            <>
              <div className="card p-4 flex items-center justify-between">
                <span className="text-sm font-medium">
                  {questions.length} Questions ({company})
                </span>
                <div className="flex items-center gap-2 text-sm font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                  <Clock className="w-4 h-4" />
                  <span>{formatTime(timerSeconds)}</span>
                </div>
              </div>

              {quizResult ? (
                <div className="space-y-4">
                  <div className="card p-6 bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800 flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold">
                        Score: {quizResult.scorePercentage}% ({quizResult.correctCount}/{quizResult.totalQuestions})
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        Attempt saved to your placement preparation history.
                      </p>
                    </div>
                    <button onClick={loadData} className="btn-primary">
                      Retake Practice
                    </button>
                  </div>

                  {(quizResult.details || []).map((item, idx) => (
                    <div key={idx} className="card p-5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-sm">
                          {idx + 1}. {item.prompt}
                        </p>
                        {item.isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs">
                        <span className="font-medium">Your Answer: </span>
                        <span className={item.isCorrect ? 'text-emerald-600' : 'text-rose-500'}>
                          {item.options?.[item.selectedOptionIndex] ?? 'Not answered'}
                        </span>
                        {!item.isCorrect && (
                          <span className="ml-3 text-emerald-600 font-medium">
                            Correct: {item.options?.[item.correctOptionIndex]}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-lg">
                        <strong>Explanation:</strong> {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSubmitMcq} className="space-y-4">
                  {questions.map((q, idx) => (
                    <div key={q._id} className="card p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                          {q.category} • {q.company} • {q.difficulty}
                        </span>
                      </div>
                      <p className="font-semibold text-sm">
                        {idx + 1}. {q.prompt}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {(q.options || []).map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition ${
                              answers[q._id] === optIdx
                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 font-medium'
                                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={q._id}
                              checked={answers[q._id] === optIdx}
                              onChange={() => setAnswers((prev) => ({ ...prev, [q._id]: optIdx }))}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button type="submit" className="btn-primary">
                    Submit Answers & View Explanations
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      ) : mode === 'coding' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Problem List */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Coding Problems ({questions.length})
            </h2>
            {questions.map((prob) => (
              <button
                key={prob._id}
                onClick={() => handleSelectProblem(prob)}
                className={`w-full text-left card p-4 transition ${
                  selectedProblem?._id === prob._id
                    ? 'ring-2 ring-indigo-500'
                    : 'hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{prob.title}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    {prob.difficulty}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {prob.category} • {prob.company}
                </p>
              </button>
            ))}
          </div>

          {/* Problem & Code Editor */}
          <div className="lg:col-span-8 space-y-4">
            {selectedProblem ? (
              <div className="card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-lg font-bold">{selectedProblem.title}</h3>
                  </div>
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="input-field w-36 py-1.5 text-xs"
                  >
                    <option value="javascript">JavaScript (Live Runner)</option>
                    <option value="python">Python (AI Check)</option>
                    <option value="cpp">C++ (AI Check)</option>
                    <option value="java">Java (AI Check)</option>
                  </select>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedProblem.prompt}
                </p>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p className="font-semibold mb-1">Sample Input</p>
                    <code className="font-mono break-all">{selectedProblem.sampleInput}</code>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                    <p className="font-semibold mb-1">Sample Output</p>
                    <code className="font-mono break-all">{selectedProblem.sampleOutput}</code>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Constraints: {selectedProblem.constraints}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHint(!showHint)}
                    className="text-xs font-medium text-amber-600 dark:text-amber-400 inline-flex items-center gap-1"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{showHint ? 'Hide Hints' : 'Show Hints'}</span>
                  </button>
                </div>

                {showHint && selectedProblem.hints?.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                    {selectedProblem.hints.map((h, i) => (
                      <p key={i}>• {h}</p>
                    ))}
                  </div>
                )}

                <textarea
                  rows={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full font-mono text-xs p-4 rounded-xl bg-slate-950 text-emerald-300 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  spellCheck={false}
                />

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={checkingCode}
                    onClick={() => handleRunCode(false)}
                    className="btn-secondary"
                  >
                    <Play className="w-4 h-4" />
                    <span>{checkingCode ? 'Running...' : 'Run Tests'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={checkingCode}
                    onClick={() => handleRunCode(true)}
                    className="btn-primary"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit & Save Score</span>
                  </button>
                </div>

                {codeCheckResult && (
                  <div
                    className={`p-4 rounded-xl border space-y-3 ${
                      codeCheckResult.passed
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                        : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">
                        {codeCheckResult.passed ? 'Accepted!' : 'Review Needed'} — Score: {codeCheckResult.score}%
                      </span>
                      {codeCheckResult.submitted && (
                        <span className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
                          Saved to Practice History
                        </span>
                      )}
                    </div>
                    <p className="text-xs">{codeCheckResult.feedback}</p>
                    {codeCheckResult.testResults?.length > 0 && (
                      <div className="space-y-1.5 text-xs font-mono">
                        {codeCheckResult.testResults.map((tc, i) => (
                          <div
                            key={i}
                            className="p-2 rounded bg-white/80 dark:bg-slate-900/80 flex flex-wrap justify-between gap-2"
                          >
                            <span>Case {i + 1}: {tc.passed ? 'PASS' : 'FAIL'}</span>
                            <span>Expected: {tc.expectedOutput} | Got: {tc.actualOutput}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {codeCheckResult.solutionApproach && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <strong>Optimal Approach:</strong> {codeCheckResult.solutionApproach}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="card p-8 text-center text-sm text-slate-500">
                Select a coding problem to start.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* HR Interview Questions Mode */
        <div className="space-y-4">
          {hrSavedMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
              {hrSavedMsg}
            </div>
          )}
          {questions.map((q, idx) => (
            <div key={q._id} className="card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                  {q.company} • {q.category}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setRevealedHr((prev) => ({ ...prev, [q._id]: !prev[q._id] }))
                  }
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {revealedHr[q._id] ? 'Hide Sample Ideal Answer' : 'Reveal Ideal Answer & Key Points'}
                </button>
              </div>
              <h3 className="font-bold text-base">
                {idx + 1}. {q.prompt}
              </h3>
              <textarea
                rows={3}
                className="input-field"
                value={hrNotes[q._id] || ''}
                onChange={(e) =>
                  setHrNotes((prev) => ({ ...prev, [q._id]: e.target.value }))
                }
                placeholder="Draft your STAR-formatted response here..."
              />
              {revealedHr[q._id] && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2 text-xs">
                  <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                    Sample Ideal Answer:
                  </p>
                  <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                    {q.idealAnswer}
                  </p>
                  {q.keyPoints?.length > 0 && (
                    <ul className="list-disc list-inside text-slate-600 dark:text-slate-300 pt-1">
                      {q.keyPoints.map((kp, ki) => (
                        <li key={ki}>{kp}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
          {questions.length > 0 && (
            <button onClick={handleMarkHrPracticed} className="btn-primary">
              <CheckCircle2 className="w-4 h-4" />
              <span>Record HR Practice Session</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}


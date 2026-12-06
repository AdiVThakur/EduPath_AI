import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  CheckCircle2,
  MessageSquare,
  Award,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import TargetRoleSelector from '../components/TargetRoleSelector';

export default function MockInterviewPage() {
  const { user } = useAuth();
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [difficulty, setDifficulty] = useState('Entry-Level');
  const [session, setSession] = useState(null);
  const [pastSessions, setPastSessions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  const loadHistory = async () => {
    try {
      const { data } = await api.get('/interview');
      setPastSessions(data.interviews || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadHistory();
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const handleStart = async (e) => {
    e.preventDefault();
    setStarting(true);
    try {
      const { data } = await api.post('/interview/start', { targetRole, difficulty });
      setSession(data.interview);
      setCurrentIdx(0);
      setAnswerText('');
      loadHistory();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not start mock interview');
    } finally {
      setStarting(false);
    }
  };

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setListening(false);
    setInterimText('');
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice-to-text is not supported in this browser. Please type your answer.');
      return;
    }

    if (listening && recognitionRef.current) {
      stopVoiceInput();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalTranscript = '';
      let currentInterim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += chunk;
        } else {
          currentInterim += chunk;
        }
      }

      if (finalTranscript.trim()) {
        const cleaned = finalTranscript.trim();
        setAnswerText((prev) =>
          prev ? `${prev.trimEnd()} ${cleaned}` : cleaned
        );
      }
      setInterimText(currentInterim.trim());
    };
    recognition.onerror = () => {
      setListening(false);
      setInterimText('');
    };
    recognition.onend = () => {
      setListening(false);
      setInterimText('');
    };
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!session || !answerText.trim()) return;
    if (listening && recognitionRef.current) {
      stopVoiceInput();
    }

    setSubmitting(true);
    try {
      const q = session.questions[currentIdx];
      const { data } = await api.post(`/interview/${session._id}/answer`, {
        questionIndex: q.index,
        userAnswer: answerText,
      });
      setSession(data.interview);
      setAnswerText('');
      loadHistory();
    } catch (err) {
      alert(err.response?.data?.message || 'Evaluation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const currentQuestion = session?.questions?.[currentIdx];
  const hasAnsweredCurrent = Boolean(currentQuestion?.userAnswer);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Mock Interview & Feedback</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Practice 5 sequential technical & behavioral questions tailored to your role with instant scoring and fluency checks.
        </p>
      </div>

      {/* Start New Interview */}
      <form onSubmit={handleStart} className="card p-6 grid sm:grid-cols-3 gap-4 items-end">
        <TargetRoleSelector
          value={targetRole}
          onChange={setTargetRole}
          required
        />
        <div>
          <label className="block text-xs font-medium mb-1">Interview Difficulty</label>
          <select
            className="input-field"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="Entry-Level">Entry-Level (Campus Placement)</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
        <button type="submit" disabled={starting} className="btn-primary h-[42px]">
          <Sparkles className="w-4 h-4" />
          <span>{starting ? 'Preparing Interview...' : 'Start 5-Question Interview'}</span>
        </button>
      </form>

      {/* Active Interview Session */}
      {session && (
        <div className="card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold">
                {session.targetRole} ({session.difficulty})
              </h2>
              <p className="text-xs text-slate-500">
                Question {currentIdx + 1} of {session.questions.length}
              </p>
            </div>

            <div className="flex gap-1.5">
              {session.questions.map((q, idx) => (
                <button
                  key={q.index}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setAnswerText('');
                  }}
                  className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                    idx === currentIdx
                      ? 'bg-indigo-600 text-white'
                      : q.userAnswer
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {session.status === 'completed' && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                  <Award className="w-5 h-5" />
                  <span>Interview Completed — Overall Score: {session.overallScore}/10</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {session.overallSummary}
                </p>
              </div>
            </div>
          )}

          {currentQuestion && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-600 text-white">
                  {currentQuestion.type}
                </span>
                <p className="text-base font-semibold leading-relaxed">
                  {currentQuestion.question}
                </p>
              </div>

              {!hasAnsweredCurrent ? (
                <form onSubmit={handleSubmitAnswer} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium">Your Answer</label>
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-lg transition ${
                        listening
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      <span>{listening ? 'Stop Voice Input' : 'Voice-to-Text'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    required
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Type or dictate a structured answer (include technical concepts, trade-offs, or STAR examples)..."
                    className="input-field"
                  />
                  {listening && (
                    <div className="px-3 py-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-700 dark:text-indigo-300">
                      <span className="font-semibold">Listening: </span>
                      <span className="italic">
                        {interimText || 'Speak clearly into your microphone...'}
                      </span>
                    </div>
                  )}
                  <button type="submit" disabled={submitting} className="btn-primary">
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Evaluating Answer...' : 'Submit Answer for AI Feedback'}</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1">
                    <p className="text-xs font-semibold text-slate-500">Your Submitted Response:</p>
                    <p className="text-sm">{currentQuestion.userAnswer}</p>
                  </div>

                  <div className="p-5 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-slate-900 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-base font-bold text-indigo-600 dark:text-indigo-400">
                        Score: {currentQuestion.score} / 10
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        Fluency: {currentQuestion.fluencyCheck}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300">
                      {currentQuestion.feedback}
                    </p>

                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-300 mb-1">
                          Strengths
                        </p>
                        <ul className="list-disc list-inside space-y-0.5">
                          {(currentQuestion.strengths || []).map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30">
                        <p className="font-semibold text-amber-700 dark:text-amber-300 mb-1">
                          Actionable Improvements
                        </p>
                        <ul className="list-disc list-inside space-y-0.5">
                          {(currentQuestion.improvements || []).map((imp, i) => (
                            <li key={i}>{imp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {currentIdx < session.questions.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setCurrentIdx(currentIdx + 1)}
                        className="btn-primary"
                      >
                        Next Question →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Past Interview Sessions */}
      {pastSessions.length > 0 && (
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold">Interview Session History</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pastSessions.map((item) => (
              <button
                key={item._id}
                onClick={() => {
                  setSession(item);
                  setCurrentIdx(0);
                }}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{item.targetRole}</span>
                  <span
                    className={`text-xs font-bold ${
                      item.status === 'completed' ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {item.status === 'completed' ? `${item.overallScore}/10` : 'In Progress'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {item.difficulty} • {new Date(item.createdAt).toLocaleDateString()}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


import { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2, Search, X } from 'lucide-react';
import api from '../api/client';

const TYPES = ['All', 'aptitude', 'technical', 'coding', 'hr'];
const COMPANIES = ['All', 'General', 'TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant'];

const INITIAL_FORM = {
  type: 'aptitude',
  category: 'Quantitative',
  company: 'TCS',
  difficulty: 'Medium',
  title: '',
  prompt: '',
  option0: '',
  option1: '',
  option2: '',
  option3: '',
  correctOptionIndex: 0,
  explanation: '',
  constraints: '',
  sampleInput: '',
  sampleOutput: '',
  solutionApproach: '',
  idealAnswer: '',
};

export default function AdminQuestionBankPage() {
  const [questions, setQuestions] = useState([]);
  const [typeFilter, setTypeFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/practice/admin/questions', {
        params: {
          type: typeFilter,
          company: companyFilter,
          search,
        },
      });
      setQuestions(data.questions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [typeFilter, companyFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadQuestions();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        category: form.category,
        company: form.company,
        difficulty: form.difficulty,
        title: form.title,
        prompt: form.prompt,
      };

      if (form.type === 'aptitude' || form.type === 'technical') {
        payload.options = [form.option0, form.option1, form.option2, form.option3].filter(
          (o) => o.trim().length > 0
        );
        payload.correctOptionIndex = Number(form.correctOptionIndex);
        payload.explanation = form.explanation;
      } else if (form.type === 'coding') {
        payload.constraints = form.constraints;
        payload.sampleInput = form.sampleInput;
        payload.sampleOutput = form.sampleOutput;
        payload.solutionApproach = form.solutionApproach;
      } else if (form.type === 'hr') {
        payload.idealAnswer = form.idealAnswer;
      }

      await api.post('/practice/admin/questions', payload);
      setForm(INITIAL_FORM);
      setShowAddForm(false);
      await loadQuestions();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add question');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question from the bank?')) return;
    try {
      await api.delete(`/practice/admin/questions/${id}`);
      setQuestions((prev) => prev.filter((q) => q._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete question');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Placement Question Bank</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage Aptitude, Technical MCQ, Coding, and HR interview questions available to students.
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="btn-primary shrink-0"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'Close Form' : 'Add Question'}</span>
        </button>
      </div>

      {/* Add Question Form */}
      {showAddForm && (
        <form onSubmit={handleCreate} className="card p-6 space-y-4 border-indigo-300 dark:border-indigo-700">
          <h2 className="text-lg font-bold">Add New Placement Question</h2>
          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Type *</label>
              <select
                className="input-field"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="aptitude">Aptitude</option>
                <option value="technical">Technical MCQ</option>
                <option value="coding">Coding</option>
                <option value="hr">HR Interview</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category *</label>
              <input
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., DSA, DBMS, Quantitative"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Company</label>
              <select
                className="input-field"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              >
                {COMPANIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Difficulty</label>
              <select
                className="input-field"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Question Title *</label>
            <input
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Short descriptive title"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Question Prompt *</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              placeholder="Full question statement..."
              required
            />
          </div>

          {(form.type === 'aptitude' || form.type === 'technical') && (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx}>
                    <label className="block text-xs font-medium mb-1">Option {idx + 1} *</label>
                    <input
                      className="input-field"
                      value={form[`option${idx}`]}
                      onChange={(e) => setForm({ ...form, [`option${idx}`]: e.target.value })}
                      required
                    />
                  </div>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Correct Option</label>
                  <select
                    className="input-field"
                    value={form.correctOptionIndex}
                    onChange={(e) => setForm({ ...form, correctOptionIndex: Number(e.target.value) })}
                  >
                    <option value={0}>Option 1</option>
                    <option value={1}>Option 2</option>
                    <option value={2}>Option 3</option>
                    <option value={3}>Option 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Explanation</label>
                  <input
                    className="input-field"
                    value={form.explanation}
                    onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                    placeholder="Why this option is correct..."
                  />
                </div>
              </div>
            </div>
          )}

          {form.type === 'coding' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Constraints</label>
                <input className="input-field" value={form.constraints} onChange={(e) => setForm({ ...form, constraints: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Solution Approach</label>
                <input className="input-field" value={form.solutionApproach} onChange={(e) => setForm({ ...form, solutionApproach: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Sample Input</label>
                <input className="input-field" value={form.sampleInput} onChange={(e) => setForm({ ...form, sampleInput: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Sample Output</label>
                <input className="input-field" value={form.sampleOutput} onChange={(e) => setForm({ ...form, sampleOutput: e.target.value })} />
              </div>
            </div>
          )}

          {form.type === 'hr' && (
            <div>
              <label className="block text-xs font-medium mb-1">Sample Ideal Answer</label>
              <textarea
                rows={3}
                className="input-field"
                value={form.idealAnswer}
                onChange={(e) => setForm({ ...form, idealAnswer: e.target.value })}
              />
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving Question...' : 'Save to Question Bank'}
          </button>
        </form>
      )}

      {/* Filter Bar */}
      <form onSubmit={handleSearchSubmit} className="card p-4 grid sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            className="input-field pl-9"
            placeholder="Search question title, prompt, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All Types' : t.toUpperCase()}
            </option>
          ))}
        </select>
        <select
          className="input-field"
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
        >
          {COMPANIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Companies' : c}
            </option>
          ))}
        </select>
      </form>

      {/* Question List */}
      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">Loading questions...</div>
      ) : questions.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-500">No questions match your filters.</div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <div key={q._id} className="card p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                    {q.type}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {q.category} • {q.company} • {q.difficulty}
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(q._id)}
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  title="Delete Question"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <h3 className="font-bold text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>{q.title}</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">{q.prompt}</p>
              {(q.type === 'aptitude' || q.type === 'technical') && q.options?.length > 0 && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  <strong>Answer:</strong> {q.options[q.correctOptionIndex]} — {q.explanation}
                </p>
              )}
              {q.type === 'hr' && q.idealAnswer && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  <strong>Ideal Answer:</strong> {q.idealAnswer}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


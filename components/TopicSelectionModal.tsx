import React, { useState } from 'react';
import { validateUserInput } from '../services/geminiService';
import { StudentProfile } from '../types';
import { Upload, BookOpen, Award, FileText, CheckCircle, HelpCircle } from 'lucide-react';

interface TopicSelectionModalProps {
  type: 'quiz' | 'worksheet' | 'flashcards' | 'chapter_explainer' | 'exam_paper';
  currentTopic: string;
  onClose: () => void;
  onSubmit: (topic: string, grade: string, settings?: { maxMarks?: number; numQuestions?: number; materials?: string }) => void;
  profile?: StudentProfile | null;
}

const typeMap = {
  quiz: { title: 'Generate a Quiz', verb: 'Generate', color: 'blue' },
  worksheet: { title: 'Create a Worksheet', verb: 'Create', color: 'green' },
  flashcards: { title: 'Make Flashcards', verb: 'Make', color: 'orange' },
  chapter_explainer: { title: 'Chapter Explainer', verb: 'Explain', color: 'purple' },
  exam_paper: { title: 'Create Board-Level Exam Paper', verb: 'Generate Board Exam', color: 'emerald' },
};

const TopicSelectionModal: React.FC<TopicSelectionModalProps> = ({ type, currentTopic, onClose, onSubmit, profile }) => {
  const [customTopic, setCustomTopic] = useState('');
  const [selectedGrade, setSelectedGrade] = useState(profile?.gradeLevel || 'Grade 9');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Exam Paper custom configurations
  const [numQuestions, setNumQuestions] = useState(10);
  const [maxMarks, setMaxMarks] = useState(100);
  const [materialsText, setMaterialsText] = useState('');
  const [fileName, setFileName] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);

  const config = typeMap[type] || typeMap.quiz; // Fallback
  const { title, verb } = config;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsReadingFile(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setMaterialsText(prev => prev ? `${prev}\n\n=== From File: ${file.name} ===\n${text}` : text);
      }
      setIsReadingFile(false);
    };
    reader.onerror = () => {
      setError("Failed to read reference material file.");
      setIsReadingFile(false);
    };
    reader.readAsText(file);
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const topic = customTopic.trim();
    if (!topic) return;

    setIsValidating(true);
    setError(null);

    let isValid = true;
    try {
      isValid = await validateUserInput(topic, 'topic');
    } catch (err) {
      console.warn('Topic validation skipped:', err);
    }
    setIsValidating(false);

    if (!isValid) {
        setError("Please enter a valid study topic.");
        return;
    }

    if (type === 'exam_paper') {
      onSubmit(topic, selectedGrade, {
        maxMarks,
        numQuestions,
        materials: materialsText.trim() || undefined
      });
    } else {
      onSubmit(topic, selectedGrade);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[500] p-2 sm:p-4 animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="topic-modal-title">
      <div className="bg-slate-900 border border-emerald-500/30 text-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        <header className="p-5 border-b border-white/10 flex justify-between items-center bg-slate-950 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📝</span>
            <div>
              <h2 id="topic-modal-title" className="text-xl sm:text-2xl font-black uppercase tracking-tight text-amber-400">{title}</h2>
              <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest mt-0.5">Professional Educational Suite</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all" aria-label="Close">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <main className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1 scrollable-container bg-slate-900/50">
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl text-xs font-bold leading-relaxed">
              ⚠️ {error}
            </div>
          )}

          {/* Grade Selection */}
          <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5">
            <label className="block text-xs font-black uppercase tracking-widest text-amber-400 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-400" /> Select Target Grade Level
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Undergrad'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`py-2.5 rounded-xl font-black text-xs transition-all ${
                    selectedGrade === g
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 scale-105 border border-emerald-400/30'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {type === 'exam_paper' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Questions Slider */}
              <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5 space-y-3">
                <label className="block text-xs font-black uppercase tracking-widest text-amber-400 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-emerald-400" /> Number of Questions
                </label>
                <div className="flex gap-2">
                  {[5, 10, 15, 20, 25].map(q => (
                    <button
                      type="button"
                      key={q}
                      onClick={() => setNumQuestions(q)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all ${
                        numQuestions === q
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-white/5 border-transparent text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {q} Qs
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={5}
                    max={50}
                    value={numQuestions}
                    onChange={e => setNumQuestions(parseInt(e.target.value))}
                    className="flex-1 accent-emerald-500 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                  <span className="text-sm font-black text-white shrink-0 tabular-nums bg-white/5 px-2.5 py-1 rounded-lg">{numQuestions}</span>
                </div>
              </div>

              {/* Max Marks Slider */}
              <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5 space-y-3">
                <label className="block text-xs font-black uppercase tracking-widest text-amber-400 flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-400" /> Maximum Marks
                </label>
                <div className="flex gap-2">
                  {[20, 40, 50, 80, 100].map(m => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setMaxMarks(m)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-black border transition-all ${
                        maxMarks === m
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-white/5 border-transparent text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {m} Marks
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={10}
                    max={200}
                    step={5}
                    value={maxMarks}
                    onChange={e => setMaxMarks(parseInt(e.target.value))}
                    className="flex-1 accent-emerald-500 h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                  <span className="text-sm font-black text-white shrink-0 tabular-nums bg-white/5 px-2.5 py-1 rounded-lg">{maxMarks} M</span>
                </div>
              </div>

              {/* Source Materials Upload & Input */}
              <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5 sm:col-span-2 space-y-4">
                <label className="block text-xs font-black uppercase tracking-widest text-amber-400 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" /> Reference Materials / Syllabus (Highly Recommended)
                </label>
                
                {/* File Dropzone */}
                <div className="border-2 border-dashed border-white/10 hover:border-emerald-500/40 rounded-xl p-4 text-center cursor-pointer transition-all relative group bg-black/20">
                  <input
                    type="file"
                    accept=".txt,.md,.json,.csv,.js,.ts"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Upload className="w-8 h-8 text-slate-400 group-hover:text-emerald-400 group-hover:scale-110 transition-all" />
                    <p className="text-xs font-bold text-slate-300">
                      {isReadingFile ? "Reading reference file..." : fileName ? `Loaded: ${fileName}` : "Drag & drop or click to upload study material file"}
                    </p>
                    <p className="text-[10px] text-slate-500">Supports text documents, outlines, syllabus copies, etc.</p>
                  </div>
                </div>

                {/* Paste Area */}
                <div>
                  <textarea
                    value={materialsText}
                    onChange={e => setMaterialsText(e.target.value)}
                    className="w-full h-24 bg-black/40 border border-white/10 hover:border-white/20 rounded-xl p-3 text-xs text-slate-300 outline-none focus:border-emerald-500 transition-all font-mono leading-relaxed"
                    placeholder="Alternatively, paste textbook chapters, teacher guidelines, syllabus, sample questions or study resources here..."
                  />
                </div>
              </div>
            </div>
          )}

          {/* Topic Input & Generation Trigger */}
          <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5">
            <form onSubmit={handleCustomSubmit}>
              <label htmlFor="custom-topic-input" className="block text-xs font-black uppercase tracking-widest text-amber-400 mb-3">
                {type === 'exam_paper' ? 'What Subject/Topic is the Exam for?' : 'Enter a topic:'}
              </label>
              <div className="flex flex-col space-y-3">
                <input
                  id="custom-topic-input"
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  className="w-full p-4 bg-black/40 border-2 border-white/10 rounded-xl focus:border-emerald-500 text-white outline-none font-bold italic text-sm placeholder-slate-500"
                  placeholder={type === 'exam_paper' ? "e.g., Chemistry Organic Compounds, WW2 European Theatre" : "e.g., The Solar System"}
                  autoFocus
                  disabled={isValidating}
                />
                 <button
                  type="submit"
                  disabled={!customTopic.trim() || isValidating || isReadingFile}
                  className={`w-full bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/20 text-white font-black uppercase tracking-widest py-4 rounded-xl transition-all shadow-lg shadow-emerald-950 disabled:opacity-20 text-xs flex items-center justify-center gap-2`}
                >
                  {isValidating ? (
                    'Validating Academic Scope...'
                  ) : (
                    <>
                      <span>{verb}</span>
                      <span className="text-[9px] px-2 py-0.5 bg-black/30 rounded-full text-emerald-300 border border-emerald-500/20">BOARD GRADE ACCURATE</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
};

export default TopicSelectionModal;

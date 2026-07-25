
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Quiz, QuizQuestion, StudentProfile } from '../types';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { Mic } from 'lucide-react';

// Global admin email for restricted access checks

interface QuizModalProps {
  quiz: Quiz;
  profile: StudentProfile | null;
  onUseHint: () => boolean;
  onClose: () => void;
  onQuizComplete: (result: { title: string, score: number, total: number }) => void;
  isAdmin?: boolean;
}

const QuizModal: React.FC<QuizModalProps> = ({ quiz, profile, onUseHint, onClose, onQuizComplete, isAdmin = false }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [unlockedAnswer, setUnlockedAnswer] = useState(false);
  const questions = quiz.questions || [];
  const currentQuestion = questions[currentQuestionIndex];

  const { isListening, toggleListening } = useSpeechRecognition(useCallback((transcript) => {
    if (currentQuestion?.type === 'short-answer') {
      setSelectedOption(prev => (prev || '') + (prev ? ' ' : '') + transcript);
    }
  }, [currentQuestion]));

  const isQuizFinished = currentQuestionIndex >= questions.length;

  const normalize = (str: string) => {
    if (!str) return "";
    return str.toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[.,!?;:]+$/, '')
      .replace(/\b(a|an|the)\b/g, '') // Remove common articles
      .replace(/\b(fc|club|football club|soccer club|sc|united|city|town|rovers|wanderers|athletic|albion)\b/g, '')
      .trim();
  };

  useEffect(() => {
    let interval: number;
    if (!isQuizFinished) interval = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isQuizFinished]);

  const handleAnswerSubmit = () => {
    if (isQuizFinished || showFeedback || !currentQuestion || !selectedOption) return;
    const normalizedUserAnswer = normalize(selectedOption);
    const possibleAnswers = currentQuestion.answer.split(',').map(a => normalize(a));
    const isCorrect = possibleAnswers.some(a => a === normalizedUserAnswer);
    if (isCorrect) setScore(s => s + 1);
    setUserAnswers(prev => [...prev, selectedOption]);
    setShowFeedback(true);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex === questions.length - 1) {
      onQuizComplete({ title: quiz.title, score, total: questions.length });
    }
    setShowFeedback(false);
    setSelectedOption(null);
    setUnlockedAnswer(false);
    setCurrentQuestionIndex(i => i + 1);
  };

  const unlockAnswer = () => {
    if (onUseHint()) { setUnlockedAnswer(true); setSelectedOption(currentQuestion.answer); }
  };

  const progress = useMemo(() => ((currentQuestionIndex) / questions.length) * 100, [currentQuestionIndex, questions.length]);

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl flex items-center justify-center z-[200] p-0 sm:p-4" role="dialog">
      <div className="bg-white rounded-none sm:rounded-[3rem] shadow-2xl w-full max-w-2xl h-full sm:h-auto sm:max-h-[92vh] flex flex-col overflow-hidden animate-pop-in">
        <header className="px-6 py-6 sm:px-8 sm:py-8 border-b border-slate-50 flex justify-between items-center bg-white sticky top-0 z-20 shrink-0">
          <div className="flex-1">
            <div className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mb-1">Quick Quiz</div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 truncate leading-none">{quiz.title}</h2>
          </div>
          <button onClick={onClose} className="p-2 sm:p-3 text-slate-300 hover:text-rose-500 transition-all rounded-full hover:bg-rose-50"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path d="M6 18L18 6M6 6l12 12" /></svg></button>
        </header>

        <main className="flex-1 overflow-y-auto p-6 sm:p-12 bg-slate-50/30 scrollable-container">
          {isQuizFinished ? (
            <div className="text-center py-8 sm:py-12 animate-fade-in-up">
               <div className="text-5xl sm:text-7xl mb-6">🎯</div>
               <h3 className="text-3xl sm:text-4xl font-black mb-2 text-slate-900">Quiz Finished!</h3>
               <p className="text-slate-500 font-bold mb-8 sm:mb-10 text-base sm:text-lg">You got {score} out of {questions.length} correct.</p>
               <button onClick={onClose} className="w-full py-4 sm:py-5 bg-indigo-600 text-white font-black rounded-2xl uppercase tracking-widest text-sm shadow-xl hover:bg-indigo-700 transition-all active:scale-95">Finish Quiz</button>
            </div>
          ) : (
            <div className="animate-fade-in-up">
                <div className="flex justify-between items-center mb-6 sm:mb-8">
                    <span className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Question {currentQuestionIndex + 1} of {questions.length}</span>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <div className="px-2 py-1 sm:px-3 sm:py-1.5 bg-amber-50 text-amber-600 rounded-lg sm:rounded-xl flex items-center gap-1.5 sm:gap-2 border border-amber-100">
                             <span className="text-xs sm:text-sm">💡</span>
                             <span className="text-[9px] sm:text-[10px] font-black uppercase tabular-nums">{profile?.hintCount || 0}</span>
                        </div>
                        <div className="px-2 py-1 sm:px-3 sm:py-1.5 bg-white rounded-lg sm:rounded-xl border border-slate-100 text-slate-400 flex items-center gap-1.5 sm:gap-2 shadow-sm font-mono text-[9px] sm:text-[10px] font-black">
                            <span>⏱️</span> {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}
                        </div>
                    </div>
                </div>
                
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mb-8 sm:mb-10">
                    <div className="h-full bg-indigo-600 transition-all duration-700" style={{ width: `${progress}%` }}></div>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black mb-8 sm:mb-10 leading-tight tracking-tight text-slate-900">{currentQuestion.question}</h3>
                
                {currentQuestion.type === 'short-answer' ? (
                  <div className="space-y-4">
                    <div className="relative group">
                      <input
                        type="text"
                        value={selectedOption || ''}
                        onChange={(e) => !showFeedback && setSelectedOption(e.target.value)}
                        placeholder="Type your answer here..."
                        className="w-full p-5 sm:p-6 pr-12 rounded-2xl border-2 border-slate-100 focus:border-indigo-500 focus:ring-0 outline-none font-bold text-base sm:text-lg transition-all"
                        disabled={showFeedback}
                        autoFocus
                      />
                      {!showFeedback && (
                        <button 
                          onClick={toggleListening}
                          className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all ${isListening ? 'bg-rose-100 text-rose-600 animate-pulse' : 'text-slate-300 hover:text-indigo-500 hover:bg-slate-100'}`}
                        >
                          <Mic className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                    {showFeedback && (
                      <div className={`p-5 sm:p-6 rounded-2xl font-bold ${currentQuestion.answer.split(',').some(a => normalize(selectedOption || '') === normalize(a)) ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                        <p className="text-[10px] uppercase tracking-widest mb-1">Correct Answer:</p>
                        <p className="text-lg sm:text-xl">{currentQuestion.answer}</p>
                        <p className="mt-3 sm:mt-4 text-xs sm:text-sm opacity-80 font-medium">{currentQuestion.explanation}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentQuestion.options?.map((option, idx) => {
                      const isSelected = selectedOption === option;
                      let btnClass = "w-full text-left p-4 sm:p-6 rounded-2xl border-2 transition-all duration-300 font-bold text-base sm:text-lg relative group ";
                      if (showFeedback) {
                          if (normalize(option) === normalize(currentQuestion.answer)) btnClass += " bg-emerald-500 border-emerald-500 text-white shadow-lg z-10";
                          else if (isSelected) btnClass += " bg-rose-50 border-rose-200 text-rose-500";
                          else btnClass += " opacity-20 border-slate-100 grayscale";
                      } else {
                          btnClass += isSelected ? " bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm z-10" : " bg-white border-slate-100 hover:border-indigo-200 hover:bg-slate-50";
                      }
                      return (
                        <button key={idx} onClick={() => !showFeedback && setSelectedOption(option)} className={btnClass} disabled={showFeedback}>
                          <span className="mr-4 sm:mr-6 opacity-30 font-black tabular-nums">{String.fromCharCode(65 + idx)}</span>
                          {option}
                        </button>
                      );
                    })}
                    {(!currentQuestion.options || currentQuestion.options.length === 0) && (
                      <p className="text-rose-500 font-bold italic text-sm">Oops! This question seems to be missing its options. Try typing the answer above or skip to the next one.</p>
                    )}
                  </div>
                )}

                {!showFeedback && !unlockedAnswer && (profile && profile.hintCount > 0) && (
                   <button onClick={unlockAnswer} className="mt-6 sm:mt-8 w-full py-4 border border-dashed border-indigo-200 rounded-2xl text-[10px] font-black uppercase text-indigo-400 tracking-widest hover:bg-indigo-50 transition-all active:scale-95">Use a Hint Token (-1 🔑)</button>
                )}
            </div>
          )}
        </main>
        
        {!isQuizFinished && (
           <footer className="p-6 sm:p-8 bg-white border-t border-slate-50 shrink-0">
              {showFeedback ? (
                 <button onClick={handleNextQuestion} className="w-full py-4 sm:py-5 bg-indigo-600 text-white font-black rounded-2xl text-sm uppercase tracking-widest shadow-xl active:scale-95 transition-all">Next Question</button>
              ) : (
                  <button onClick={handleAnswerSubmit} disabled={!selectedOption} className="w-full py-4 sm:py-5 bg-slate-900 text-white font-black rounded-2xl text-sm uppercase tracking-widest shadow-xl disabled:opacity-20 transition-all active:scale-95">Check My Answer</button>
              )}
           </footer>
        )}
      </div>
    </div>
  );
};

export default QuizModal;

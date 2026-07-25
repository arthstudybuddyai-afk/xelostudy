import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Award, BookOpen, Clock, FileText, CheckCircle2, XCircle, RotateCcw, Sparkles, ShieldAlert, ChevronDown, Check, Play, Pause } from 'lucide-react';
import { ExamPaper, StudentProfile } from '../types';
import jsPDF from 'jspdf';
import { gradeExamAnswers } from '../services/geminiService';

interface ExamPaperModalProps {
  examPaper: ExamPaper;
  profile: StudentProfile | null;
  onClose: () => void;
  onComplete: (score: number, maxScore: number) => void;
}

export const ExamPaperModal: React.FC<ExamPaperModalProps> = ({
  examPaper,
  profile,
  onClose,
  onComplete,
}) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  
  // High-Power Features State
  const [timeRemaining, setTimeRemaining] = useState(examPaper.timeLimitMinutes * 60);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [focusLossCount, setFocusLossCount] = useState(0);
  const [showProctorAlert, setShowProctorAlert] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [aiGradingResult, setAiGradingResult] = useState<any>(null);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Section divisions
  const mcqQuestions = examPaper.questions.filter((q) => q.type === 'mcq');
  const shortQuestions = examPaper.questions.filter((q) => q.type === 'short');
  const longQuestions = examPaper.questions.filter((q) => q.type === 'long');

  const perQuestionMark = examPaper.maxMarks ? Math.round(examPaper.maxMarks / examPaper.questions.length) : 10;

  // Timer Effect
  useEffect(() => {
    if (submitted || isTimerPaused || isGrading) return;
    
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinalSubmit(); // Auto submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [submitted, isTimerPaused, isGrading]);

  // Proctor Mode Focus Loss Tracking
  useEffect(() => {
    if (submitted || isGrading) return;

    const handleBlur = () => {
      setFocusLossCount((prev) => {
        const next = prev + 1;
        setShowProctorAlert(true);
        setTimeout(() => setShowProctorAlert(false), 6000);
        return next;
      });
    };

    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [submitted, isGrading]);

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setExportDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (questionId: string, option: string) => {
    if (submitted || isGrading) return;
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleShortChange = (questionId: string, text: string) => {
    if (submitted || isGrading) return;
    setAnswers((prev) => ({ ...prev, [questionId]: text }));
  };

  const handleToggleSolution = (questionId: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  // Score calculation for MCQs
  const getMcqScore = () => {
    let score = 0;
    mcqQuestions.forEach((q) => {
      if (answers[q.id] === q.correctAnswer) {
        score += 10; // 10 marks per MCQ (max 50)
      }
    });
    return score;
  };

  const getSubmissionsCount = () => {
    return examPaper.questions.filter((q) => answers[q.id]?.trim()).length;
  };

  const handleFinalSubmit = async () => {
    setIsGrading(true);
    
    const mcqScore = getMcqScore();
    try {
      // Powerful AI Examiner grading written answers
      const grading = await gradeExamAnswers(examPaper, answers, profile || undefined);
      setAiGradingResult(grading);
      setSubmitted(true);
      
      // Calculate total composite score (max 100)
      const totalScore = mcqScore + (grading?.overallScore || 0);
      onComplete(totalScore, 100);
    } catch (err) {
      console.error("AI grading failed, using local scoring fallback:", err);
      setSubmitted(true);
      onComplete(mcqScore, 50);
    } finally {
      setIsGrading(false);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
    setRevealedSolutions({});
    setTimeRemaining(examPaper.timeLimitMinutes * 60);
    setIsTimerPaused(false);
    setFocusLossCount(0);
    setAiGradingResult(null);
  };

  // Multi-option high-powered PDF download
  const handleDownloadPDF = (type: 'blank' | 'completed' | 'graded' = 'blank') => {
    const doc = new jsPDF();
    
    // Theme Colors
    const primaryRGB = [30, 58, 138]; // Deep blue
    const accentRGB = [79, 70, 229]; // Indigo
    const textRGB = [33, 41, 54]; // Deep charcoal
    
    // Header block
    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.rect(0, 0, 210, 42, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(18);
    
    let titleText = examPaper.title.toUpperCase();
    if (type === 'completed') titleText += " (COMPLETED EXAM)";
    if (type === 'graded') titleText += " (OFFICIAL EVALUATION REPORT)";
    
    const splitTitle = doc.splitTextToSize(titleText, 180);
    doc.text(splitTitle, 15, 16);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Subject: ${examPaper.subject}   |   Grade: ${examPaper.gradeLevel}`, 15, 30);
    doc.text(`Time Limit: ${examPaper.timeLimitMinutes} Mins   |   Max Marks: 100 Marks   |   Student: ${profile?.name || 'Academic Scholar'}`, 15, 35);

    let currentY = 55;
    
    // Graded Report summary banner (top of paper)
    if (type === 'graded' && aiGradingResult) {
      doc.setFillColor(243, 244, 246); // Light gray box
      doc.setDrawColor(229, 231, 235);
      doc.rect(15, currentY, 180, 32, 'FD');
      
      doc.setTextColor(30, 58, 138);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(`EVALUATION SUMMARY REPORT (INTELLIGENT AI GRADING):`, 20, currentY + 6);
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(16, 185, 129); // Emerald
      const mcqScore = getMcqScore();
      const writtenScore = aiGradingResult.overallScore || 0;
      const totalScore = mcqScore + writtenScore;
      doc.text(`TOTAL SCORE: ${totalScore} / 100 Marks (MCQ: ${mcqScore}/50 | Written: ${writtenScore}/50)`, 20, currentY + 14);
      
      doc.setTextColor(71, 85, 105);
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8.5);
      const splitFeedback = doc.splitTextToSize(`Examiner's Remarks: ${aiGradingResult.overallFeedback}`, 170);
      doc.text(splitFeedback, 20, currentY + 20);
      
      currentY += 42;
    }

    // Instructions Section
    doc.setTextColor(textRGB[0], textRGB[1], textRGB[2]);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('EXAMINATION INSTRUCTIONS TO CANDIDATES:', 15, currentY);
    currentY += 8;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    examPaper.instructions.forEach((inst, index) => {
      doc.text(`${index + 1}. ${inst}`, 15, currentY);
      currentY += 5;
    });

    currentY += 8;

    // Render Section A (MCQs)
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text('SECTION A: MULTIPLE CHOICE QUESTIONS (50 MARKS)', 15, currentY);
    currentY += 10;

    mcqQuestions.forEach((q, index) => {
      if (currentY > 260) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(50, 50, 50);
      const splitQuestion = doc.splitTextToSize(`Q${index + 1}. ${q.question}`, 180);
      doc.text(splitQuestion, 15, currentY);
      currentY += (splitQuestion.length * 5) + 2;

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(9);
      q.options?.forEach((opt, oIdx) => {
        const optionLabel = `${String.fromCharCode(65 + oIdx)}) ${opt}`;
        
        // Highlights for completed or graded sheet
        if (type !== 'blank') {
          const isSelected = answers[q.id] === opt;
          const isCorrect = opt === q.correctAnswer;
          if (isSelected && isCorrect) {
            doc.setTextColor(16, 185, 129); // Correct green
            doc.setFont('Helvetica', 'bold');
            doc.text(`${optionLabel}  [SELECTED & CORRECT] ✓`, 20, currentY);
          } else if (isSelected && !isCorrect) {
            doc.setTextColor(239, 68, 68); // Red error
            doc.setFont('Helvetica', 'bold');
            doc.text(`${optionLabel}  [STUDENT ANSWER - INCORRECT] ✕`, 20, currentY);
          } else if (isCorrect) {
            doc.setTextColor(16, 185, 129); // Show correct answer as key
            doc.setFont('Helvetica', 'bold');
            doc.text(`${optionLabel}  [CORRECT KEY]`, 20, currentY);
          } else {
            doc.setTextColor(120, 120, 120);
            doc.setFont('Helvetica', 'normal');
            doc.text(optionLabel, 20, currentY);
          }
        } else {
          doc.setTextColor(50, 50, 50);
          doc.text(optionLabel, 20, currentY);
        }
        currentY += 5;
      });

      // Show Marks
      if (type !== 'blank') {
        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(8.5);
        const isCorrect = answers[q.id] === q.correctAnswer;
        if (isCorrect) {
          doc.setTextColor(16, 185, 129);
          doc.text(`Marks Awarded: 10/10`, 15, currentY);
        } else {
          doc.setTextColor(239, 68, 68);
          doc.text(`Marks Awarded: 0/10 (Correct Answer: ${q.correctAnswer})`, 15, currentY);
        }
        currentY += 6;
      }

      doc.setTextColor(50, 50, 50);
      currentY += 2;
    });

    // Render Section B (Short Answers)
    if (currentY > 240) {
      doc.addPage();
      currentY = 20;
    } else {
      currentY += 8;
    }

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text('SECTION B: SHORT ANSWER QUESTIONS (30 MARKS)', 15, currentY);
    currentY += 10;

    shortQuestions.forEach((q, index) => {
      if (currentY > 240) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(50, 50, 50);
      const splitQuestion = doc.splitTextToSize(`Q${index + 6}. ${q.question}`, 180);
      doc.text(splitQuestion, 15, currentY);
      currentY += (splitQuestion.length * 5) + 4;

      if (type === 'blank') {
        doc.setDrawColor(200, 200, 200);
        for (let i = 0; i < 3; i++) {
          doc.line(15, currentY, 195, currentY);
          currentY += 8;
        }
      } else {
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        const ansText = answers[q.id] || '[No Answer Provided]';
        const splitAns = doc.splitTextToSize(`Student Answer: ${ansText}`, 175);
        doc.text(splitAns, 20, currentY);
        currentY += (splitAns.length * 5) + 4;
        
        if (type === 'graded' && aiGradingResult) {
          const grading = aiGradingResult.questionGrading?.find((g: any) => g.questionId === q.id);
          if (grading) {
            doc.setFillColor(243, 244, 246);
            doc.rect(18, currentY, 175, 20, 'F');
            
            doc.setTextColor(16, 185, 129);
            doc.setFont('Helvetica', 'bold');
            doc.text(`Score Awarded: ${grading.score} / 10 Marks`, 22, currentY + 5);
            
            doc.setTextColor(71, 85, 105);
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(8);
            const feedbackText = doc.splitTextToSize(`Examiner Critique: ${grading.feedback}`, 168);
            doc.text(feedbackText, 22, currentY + 10);
            currentY += 24;
          }
        }
      }
      currentY += 4;
    });

    // Render Section C (Long Answers)
    if (currentY > 230) {
      doc.addPage();
      currentY = 20;
    } else {
      currentY += 8;
    }

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text('SECTION C: STRUCTURAL / LONG QUESTIONS (20 MARKS)', 15, currentY);
    currentY += 10;

    longQuestions.forEach((q, index) => {
      if (currentY > 230) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(50, 50, 50);
      const splitQuestion = doc.splitTextToSize(`Q${index + 9}. ${q.question}`, 180);
      doc.text(splitQuestion, 15, currentY);
      currentY += (splitQuestion.length * 5) + 4;

      if (type === 'blank') {
        doc.setDrawColor(200, 200, 200);
        for (let i = 0; i < 5; i++) {
          doc.line(15, currentY, 195, currentY);
          currentY += 8;
        }
      } else {
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        const ansText = answers[q.id] || '[No Answer Provided]';
        const splitAns = doc.splitTextToSize(`Student Answer: ${ansText}`, 175);
        doc.text(splitAns, 20, currentY);
        currentY += (splitAns.length * 5) + 4;
        
        if (type === 'graded' && aiGradingResult) {
          const grading = aiGradingResult.questionGrading?.find((g: any) => g.questionId === q.id);
          if (grading) {
            doc.setFillColor(243, 244, 246);
            doc.rect(18, currentY, 175, 20, 'F');
            
            doc.setTextColor(16, 185, 129);
            doc.setFont('Helvetica', 'bold');
            doc.text(`Score Awarded: ${grading.score} / 10 Marks`, 22, currentY + 5);
            
            doc.setTextColor(71, 85, 105);
            doc.setFont('Helvetica', 'normal');
            doc.setFontSize(8);
            const feedbackText = doc.splitTextToSize(`Examiner Critique: ${grading.feedback}`, 168);
            doc.text(feedbackText, 22, currentY + 10);
            currentY += 24;
          }
        }
      }
      currentY += 4;
    });

    // Add Solution Scheme page for Teacher references or Blank Paper downloads
    if (type === 'blank' || type === 'graded') {
      doc.addPage();
      doc.setFillColor(30, 58, 138);
      doc.rect(0, 0, 210, 25, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('CONFIDENTIAL SOLUTIONS GUIDE & GRADING SCHEME', 15, 16);

      currentY = 40;
      examPaper.questions.forEach((q, index) => {
        if (currentY > 265) {
          doc.addPage();
          currentY = 20;
        }

        doc.setFont('Helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(50, 50, 50);
        doc.text(`Q${index + 1} Suggested Solution Scheme:`, 15, currentY);
        currentY += 5;

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8.5);
        const splitAns = doc.splitTextToSize(q.correctAnswer, 180);
        doc.text(splitAns, 15, currentY);
        currentY += (splitAns.length * 5) + 6;
      });
    }

    const fileName = `${examPaper.subject.toLowerCase().replace(/[^a-z0-9]/g, '_')}_exam_${type}.pdf`;
    doc.save(fileName);
    setExportDropdownOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto font-sans">
      
      {/* Proctor Warnings Overlay Alert */}
      <AnimatePresence>
        {showProctorAlert && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 bg-rose-600 border border-rose-400 text-white shadow-2xl px-6 py-4 rounded-2xl flex items-center gap-4 max-w-md"
          >
            <ShieldAlert className="w-8 h-8 text-white shrink-0 animate-bounce" />
            <div>
              <h5 className="font-extrabold text-sm uppercase tracking-wide">Proctoring System Alert</h5>
              <p className="text-xs text-rose-100 mt-0.5">Focus loss detected ({focusLossCount}/3). You are in an active examination. Please maintain absolute academic honesty.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Grading Loader Overlay */}
      <AnimatePresence>
        {isGrading && (
          <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center text-white">
            <div className="relative mb-8">
              <div className="w-24 h-24 rounded-full border-4 border-indigo-600/20 border-t-indigo-500 animate-spin"></div>
              <Sparkles className="w-10 h-10 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
            </div>
            
            <h3 className="text-2xl font-black italic uppercase tracking-tight text-white mb-2">Neural Grading Engine Active</h3>
            <p className="text-xs text-indigo-300 font-semibold tracking-widest uppercase animate-pulse mb-6">AI Examiner is analyzing your scripts...</p>
            
            <div className="max-w-md bg-white/5 border border-white/10 rounded-2xl p-4 text-left space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-bold">
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping"></div>
                Analyzing linguistic clarity and conceptual flow
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-bold">
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping" style={{ animationDelay: '0.5s' }}></div>
                Comparing student answers against formal scheme keys
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400 font-bold">
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping" style={{ animationDelay: '1s' }}></div>
                Formulating personalized constructive remarks
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] border border-slate-200">
        
        {/* Top bar / Examination Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="px-2.5 py-0.5 bg-indigo-600 rounded text-[9px] font-black tracking-widest uppercase text-white">Academic Examination Hall</span>
              <span className="text-slate-400 text-xs font-mono font-bold">{examPaper.gradeLevel}</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white leading-tight">{examPaper.title}</h2>
          </div>
          
          <div className="flex items-center gap-2 self-stretch sm:self-auto relative" ref={dropdownRef}>
            
            {/* Export options dropdown */}
            <div className="relative flex-1 sm:flex-none">
              <button
                onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-emerald-950/30"
              >
                <Download className="w-4 h-4" /> Export Paper <ChevronDown className="w-3.5 h-3.5" />
              </button>
              
              <AnimatePresence>
                {exportDropdownOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 py-1.5 text-slate-800"
                  >
                    <button 
                      onClick={() => handleDownloadPDF('blank')}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs font-bold flex items-center justify-between border-b border-slate-100"
                    >
                      <span>Blank Question Paper</span>
                      <Check className="w-3.5 h-3.5 text-emerald-600 opacity-30" />
                    </button>
                    {submitted && (
                      <>
                        <button 
                          onClick={() => handleDownloadPDF('completed')}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs font-bold flex items-center justify-between border-b border-slate-100"
                        >
                          <span>Your Written Submission</span>
                          <Check className="w-3.5 h-3.5 text-indigo-500 opacity-30" />
                        </button>
                        <button 
                          onClick={() => handleDownloadPDF('graded')}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs font-bold flex items-center justify-between text-indigo-600 bg-indigo-50/40"
                        >
                          <span>AI Evaluated Report Card</span>
                          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all border border-slate-700"
            >
              Exit
            </button>
          </div>
        </div>

        {/* Proctor Mode Status Rail */}
        {!submitted && (
          <div className="bg-slate-950 text-slate-300 px-4 sm:px-8 py-2.5 border-b border-slate-800 flex justify-between items-center text-xs font-mono font-bold tracking-tight">
            <div className="flex items-center gap-2 text-[10px]">
              <span className={`w-2 h-2 rounded-full ${focusLossCount > 0 ? 'bg-rose-500 animate-ping' : 'bg-emerald-500 animate-pulse'}`}></span>
              <span>PROCTORING SECURE • DETECTED LEAVES: {focusLossCount}</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                <span className={`${timeRemaining < 300 ? 'text-rose-500 animate-pulse font-black' : 'text-slate-200'}`}>
                  {formatTime(timeRemaining)} REMAINING
                </span>
              </div>
              <button 
                onClick={() => setIsTimerPaused(!isTimerPaused)}
                className="p-1 hover:bg-slate-800 rounded transition-all text-indigo-400 hover:text-indigo-300"
                title={isTimerPaused ? "Resume Exam" : "Pause Exam"}
              >
                {isTimerPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Paper Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8 scrollable-container bg-slate-50/30">
          
          {/* AI Examination Certificate / Summary Report Dashboard */}
          {submitted && aiGradingResult && (
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-indigo-900 text-white rounded-[2rem] p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden border border-indigo-700"
            >
              <div className="absolute -right-10 -bottom-10 opacity-10">
                <Award className="w-48 h-48" />
              </div>
              
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-indigo-800 pb-5">
                <div>
                  <span className="text-[10px] bg-indigo-500 text-indigo-100 font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">Official Report Card</span>
                  <h3 className="text-xl sm:text-2xl font-black italic uppercase tracking-tighter mt-1">AI Evaluator Grade Sheet</h3>
                </div>
                
                <div className="text-right bg-white/10 px-5 py-3 rounded-2xl border border-white/10 shrink-0">
                  <span className="block text-[8px] uppercase tracking-widest text-indigo-200 font-bold">Total Composite Marks</span>
                  <span className="text-2xl sm:text-3xl font-black tracking-tight text-emerald-400">
                    {getMcqScore() + (aiGradingResult.overallScore || 0)} <span className="text-sm font-normal text-white">/ 100</span>
                  </span>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" /> Executive Remarks
                </h4>
                <p className="text-xs sm:text-sm font-bold text-slate-100 leading-relaxed bg-black/20 p-4 rounded-xl border border-white/5">
                  "{aiGradingResult.overallFeedback}"
                </p>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                  <span className="text-[9px] uppercase tracking-widest text-indigo-300 font-bold block mb-0.5">Section A (MCQ)</span>
                  <span className="text-sm font-bold text-slate-100">{getMcqScore()} / 50 Marks</span>
                </div>
                <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                  <span className="text-[9px] uppercase tracking-widest text-indigo-300 font-bold block mb-0.5">Section B & C (Written)</span>
                  <span className="text-sm font-bold text-slate-100">{aiGradingResult.overallScore || 0} / 50 Marks</span>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                  <span className="text-[9px] uppercase tracking-widest text-emerald-300 font-bold block mb-0.5">Examiner Evaluation</span>
                  <span className="text-sm font-extrabold text-emerald-400">SUCCESSFULLY MARKED</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Header instructions block */}
          <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <span className="block text-[9px] font-mono text-slate-400 uppercase font-black tracking-wider">Subject</span>
                <span className="font-extrabold text-slate-800 text-xs sm:text-sm truncate block">{examPaper.subject}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-center">
                <span className="block text-[9px] font-mono text-slate-400 uppercase font-black tracking-wider">Max Marks</span>
                <span className="font-black text-indigo-600 text-sm sm:text-base">{examPaper.maxMarks || 100} Marks</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-center">
                <span className="block text-[9px] font-mono text-slate-400 uppercase font-black tracking-wider flex items-center justify-center gap-1"><Clock className="w-3.5 h-3.5" /> Time Limit</span>
                <span className="font-black text-indigo-600 text-sm sm:text-base">{examPaper.timeLimitMinutes} Mins</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-center">
                <span className="block text-[9px] font-mono text-slate-400 uppercase font-black tracking-wider">Questions</span>
                <span className="font-black text-emerald-600 text-sm sm:text-base">{examPaper.questions.length} Total</span>
              </div>
            </div>
            
            <div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Instructions to Candidates:</span>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5">
                {examPaper.instructions.map((inst, i) => (
                  <li key={i} className="font-semibold leading-relaxed">{inst}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Section A */}
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-2">
              <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse"></span> Section A: Multiple Choice Questions ({mcqQuestions.length} Qs)
              </h3>
            </div>
            
            <div className="space-y-6">
              {mcqQuestions.map((q, index) => {
                const isCorrect = answers[q.id] === q.correctAnswer;
                const globalIndex = examPaper.questions.findIndex((gq) => gq.id === q.id) + 1;
                return (
                  <div key={q.id} className="border border-slate-200 bg-white p-4 sm:p-6 rounded-2xl space-y-4 hover:border-slate-300 transition-all">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex-1 leading-relaxed">
                        <span className="font-mono text-slate-400 mr-2 font-black">Q{globalIndex}.</span>
                        {q.question}
                      </h4>
                      
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[9px] font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-black uppercase tracking-wider">{perQuestionMark} Marks</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {q.options?.map((opt, oIdx) => {
                        const letter = String.fromCharCode(65 + oIdx);
                        const isSelected = answers[q.id] === opt;
                        let optionStyle = "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
                        if (isSelected) {
                          optionStyle = "border-indigo-600 bg-indigo-50/70 text-indigo-900 shadow-sm ring-1 ring-indigo-600";
                        }
                        if (submitted) {
                          const isOptCorrect = opt === q.correctAnswer;
                          if (isOptCorrect) {
                            optionStyle = "border-emerald-600 bg-emerald-50 text-emerald-950 font-bold ring-1 ring-emerald-500";
                          } else if (isSelected) {
                            optionStyle = "border-rose-300 bg-rose-50 text-rose-950 ring-1 ring-rose-400";
                          }
                        }

                        return (
                          <button
                            key={opt}
                            disabled={submitted || isGrading}
                            onClick={() => handleSelectOption(q.id, opt)}
                            className={`flex items-center gap-3 p-3.5 text-left rounded-xl border text-xs transition-all ${optionStyle}`}
                          >
                            <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[10px] border shrink-0 ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>{letter}</span>
                            <span className="font-semibold">{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div className={`text-xs p-3.5 rounded-xl flex items-start gap-2.5 ${isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50/70 text-rose-800'}`}>
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                            <div>
                              <span className="font-bold">Correct!</span> 10 Marks Awarded. Excellent conceptual grasp.
                            </div>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                            <div className="flex-1">
                              <span className="font-bold">Incorrect response.</span> Correct Answer is <strong className="underline text-rose-950">{q.correctAnswer}</strong>. 0 marks scored.
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section B */}
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-2">
              <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse"></span> Section B: Short Answer Questions ({shortQuestions.length} Qs)
              </h3>
            </div>
            
            <div className="space-y-6">
              {shortQuestions.map((q, index) => {
                const solutionRevealed = revealedSolutions[q.id];
                const aiGrading = aiGradingResult?.questionGrading?.find((g: any) => g.questionId === q.id);
                const globalIndex = examPaper.questions.findIndex((gq) => gq.id === q.id) + 1;
                return (
                  <div key={q.id} className="border border-slate-200 bg-white p-4 sm:p-6 rounded-2xl space-y-4 hover:border-slate-300 transition-all">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex-1 leading-relaxed">
                        <span className="font-mono text-slate-400 mr-2 font-black">Q{globalIndex}.</span>
                        {q.question}
                      </h4>
                      
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[9px] font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-black uppercase tracking-wider">{perQuestionMark} Marks</span>
                      </div>
                    </div>

                    <textarea
                      disabled={submitted || isGrading}
                      value={answers[q.id] || ''}
                      onChange={(e) => handleShortChange(q.id, e.target.value)}
                      placeholder="Type your structured academic response here..."
                      className="w-full h-28 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none transition-all font-semibold text-slate-800"
                    />

                    {/* AI Grading Detail card for this written question */}
                    {submitted && aiGrading && (
                      <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">Official Examiner Evaluation</span>
                          <span className={`text-[10px] font-black px-3 py-1 rounded-full ${aiGrading.score >= 8 ? 'bg-emerald-100 text-emerald-800' : aiGrading.score >= 5 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                            SCORE: {aiGrading.score} / 10 MARKS
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-700 font-bold leading-relaxed">{aiGrading.feedback}</p>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <div>
                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">Identified Key Terms:</span>
                            {aiGrading.keyPointsIdentified?.length > 0 ? (
                              <ul className="text-[10px] text-slate-600 space-y-1">
                                {aiGrading.keyPointsIdentified.map((pt: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5 font-bold">
                                    <span className="text-emerald-500">✓</span> {pt}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[10px] italic text-slate-400">None detected.</span>
                            )}
                          </div>
                          <div>
                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">Missing Core Concepts:</span>
                            {aiGrading.keyPointsMissing?.length > 0 ? (
                              <ul className="text-[10px] text-slate-600 space-y-1">
                                {aiGrading.keyPointsMissing.map((pt: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5 font-semibold">
                                    <span className="text-rose-400">•</span> {pt}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[10px] text-emerald-600 font-bold">Perfect conceptual completeness!</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-3 pt-1">
                      <div className="flex justify-between items-center">
                        <button
                          onClick={() => handleToggleSolution(q.id)}
                          className="text-[10px] font-mono font-black text-indigo-600 hover:text-indigo-500 uppercase tracking-widest flex items-center gap-1.5"
                        >
                          {solutionRevealed ? 'Hide grading scheme' : '🔑 View Official solution guide & key terms'}
                        </button>
                      </div>

                      <AnimatePresence>
                        {solutionRevealed && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="bg-emerald-50/60 border border-emerald-100 p-4 rounded-xl text-xs text-emerald-950 space-y-1.5">
                              <span className="font-extrabold text-emerald-800 block uppercase tracking-wider text-[9px]">Model Grading Reference Guide:</span>
                              <p className="italic font-medium leading-relaxed">{q.correctAnswer}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section C */}
          <div className="space-y-6">
            <div className="border-b border-slate-200 pb-2">
              <h3 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse"></span> Section C: Structural / Long Questions ({longQuestions.length} Qs)
              </h3>
            </div>
            
            <div className="space-y-6">
              {longQuestions.map((q, index) => {
                const solutionRevealed = revealedSolutions[q.id];
                const aiGrading = aiGradingResult?.questionGrading?.find((g: any) => g.questionId === q.id);
                const globalIndex = examPaper.questions.findIndex((gq) => gq.id === q.id) + 1;
                return (
                  <div key={q.id} className="border border-slate-200 bg-white p-4 sm:p-6 rounded-2xl space-y-4 hover:border-slate-300 transition-all">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex-1 leading-relaxed">
                        <span className="font-mono text-slate-400 mr-2 font-black">Q{globalIndex}.</span>
                        {q.question}
                      </h4>
                      
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[9px] font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-black uppercase tracking-wider">{perQuestionMark} Marks</span>
                      </div>
                    </div>

                    <textarea
                      disabled={submitted || isGrading}
                      value={answers[q.id] || ''}
                      onChange={(e) => handleShortChange(q.id, e.target.value)}
                      placeholder="Type your highly comprehensive, analytical analytical essay solution here..."
                      className="w-full h-44 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none transition-all font-semibold text-slate-800"
                    />

                    {/* AI Grading card for written long questions */}
                    {submitted && aiGrading && (
                      <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4 space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700">Official Examiner Evaluation</span>
                          <span className={`text-[10px] font-black px-3 py-1 rounded-full ${aiGrading.score >= 8 ? 'bg-emerald-100 text-emerald-800' : aiGrading.score >= 5 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                            SCORE: {aiGrading.score} / 10 MARKS
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-700 font-bold leading-relaxed">{aiGrading.feedback}</p>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <div>
                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">Identified Key Terms:</span>
                            {aiGrading.keyPointsIdentified?.length > 0 ? (
                              <ul className="text-[10px] text-slate-600 space-y-1">
                                {aiGrading.keyPointsIdentified.map((pt: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5 font-bold">
                                    <span className="text-emerald-500">✓</span> {pt}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[10px] italic text-slate-400">None detected.</span>
                            )}
                          </div>
                          <div>
                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-1">Missing Core Concepts:</span>
                            {aiGrading.keyPointsMissing?.length > 0 ? (
                              <ul className="text-[10px] text-slate-600 space-y-1">
                                {aiGrading.keyPointsMissing.map((pt: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5 font-semibold">
                                    <span className="text-rose-400">•</span> {pt}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[10px] text-emerald-600 font-bold">Perfect conceptual completeness!</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-3 pt-1">
                      <div className="flex justify-between items-center">
                        <button
                          onClick={() => handleToggleSolution(q.id)}
                          className="text-[10px] font-mono font-black text-indigo-600 hover:text-indigo-500 uppercase tracking-widest flex items-center gap-1.5"
                        >
                          {solutionRevealed ? 'Hide grading scheme' : '🔑 View Official solution guide & key terms'}
                        </button>
                      </div>

                      <AnimatePresence>
                        {solutionRevealed && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="bg-emerald-50/60 border border-emerald-100 p-4 rounded-xl text-xs text-emerald-950 space-y-1.5">
                              <span className="font-extrabold text-emerald-800 block uppercase tracking-wider text-[9px]">Model Grading Reference Guide:</span>
                              <p className="italic font-medium leading-relaxed">{q.correctAnswer}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="bg-slate-50 p-4 sm:p-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-xs text-slate-500 font-bold">
            {submitted ? (
              <span className="text-emerald-600 font-extrabold flex items-center gap-1.5">
                <Award className="w-5 h-5" /> Completed! Final Score: {getMcqScore() + (aiGradingResult?.overallScore || 0)}/100 Marks. AI assessment saved.
              </span>
            ) : (
              <span>Progress: <strong className="text-slate-800 font-black">{getSubmissionsCount()}</strong> of <strong className="text-slate-800 font-black">{examPaper.questions.length}</strong> questions filled</span>
            )}
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto">
            {submitted ? (
              <>
                <button
                  onClick={handleReset}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-5 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                >
                  <RotateCcw className="w-4 h-4" /> Reset Exam
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 sm:flex-none px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all border border-indigo-700"
                >
                  Done
                </button>
              </>
            ) : (
              <button
                onClick={handleFinalSubmit}
                disabled={getSubmissionsCount() === 0 || isGrading}
                className="w-full sm:w-auto px-8 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-indigo-900/15 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Submit & Grade Exam
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

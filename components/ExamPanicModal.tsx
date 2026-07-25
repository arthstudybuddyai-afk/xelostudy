import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, ShieldAlert, Sparkles, RefreshCw, Calendar, Flame, Check, 
  AlertOctagon, Trophy, Award, BookOpen, HelpCircle, Layers, 
  Volume2, VolumeX, Heart, Smile, Activity, ArrowRight, BookMarked, 
  Clock, ThumbsUp, PlusCircle
} from 'lucide-react';
import { generatePanicModePlan, scoreTeachToLearn, PanicPlanResult } from '../services/geminiService';
import { StudentProfile } from '../types';

interface ExamPanicModalProps {
  profile: StudentProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onAddXP?: (amount: number) => void;
  onTriggerQuiz?: (topic: string) => void;
  onTriggerWorksheet?: (topic: string) => void;
  onTriggerFlashcards?: (topic: string) => void;
  onTriggerExplainer?: (topic: string) => void;
}

export const ExamPanicModal: React.FC<ExamPanicModalProps> = ({ 
  profile, 
  isOpen, 
  onClose, 
  onAddXP,
  onTriggerQuiz,
  onTriggerWorksheet,
  onTriggerFlashcards,
  onTriggerExplainer
}) => {
  const [chapters, setChapters] = useState('Quadratic algebraic factors, Vector dot products, Mitosis cell cycles, Hamlet Act 3-5');
  const [daysLeft, setDaysLeft] = useState('3 days');
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [result, setResult] = useState<PanicPlanResult | null>(null);

  // Advanced features state
  const [activeChapters, setActiveChapters] = useState<string[]>([]);
  const [completedChapters, setCompletedChapters] = useState<Record<string, boolean>>({});
  
  // Feynman challenge state
  const [feynmanTopic, setFeynmanTopic] = useState('');
  const [feynmanExplanation, setFeynmanExplanation] = useState('');
  const [isFeynmanChecking, setIsFeynmanChecking] = useState(false);
  const [feynmanResult, setFeynmanResult] = useState<{
    score: number;
    missingConcepts: string[];
    suggestions: string[];
  } | null>(null);

  // Breathing reset state
  const [breathPhase, setBreathPhase] = useState<'idle' | 'inhale' | 'hold' | 'exhale'>('idle');
  const [breathTimer, setBreathTimer] = useState(0);
  const breathIntervalRef = useRef<any>(null);

  // Focus soundscape state (Brown noise generator via Web Audio API)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const focusNoiseRef = useRef<{
    source: AudioScheduledSourceNode | null;
    biquadFilter: BiquadFilterNode | null;
    gainNode: GainNode | null;
  } | null>(null);
  const [isFocusHumPlaying, setIsFocusHumPlaying] = useState(false);

  // Cleanup on unmount/close
  useEffect(() => {
    return () => {
      if (breathIntervalRef.current) clearInterval(breathIntervalRef.current);
      try {
        if (focusNoiseRef.current && focusNoiseRef.current.source) {
          focusNoiseRef.current.source.stop();
        }
        if (audioCtxRef.current) {
          audioCtxRef.current.close();
        }
      } catch (e) {}
    };
  }, []);

  const handlePanicExecution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapters.trim()) return;

    setIsAIThinking(true);
    setResult(null);
    setFeynmanResult(null);
    setFeynmanTopic('');

    const remainingArray = chapters.split(',').map(s => s.trim()).filter(Boolean);
    setActiveChapters(remainingArray);
    
    // Reset checked ones
    const initialChecked: Record<string, boolean> = {};
    remainingArray.forEach(c => {
      initialChecked[c] = false;
    });
    setCompletedChapters(initialChecked);

    try {
      const res = await generatePanicModePlan(daysLeft, remainingArray, profile?.gradeLevel || 'Grade 9');
      if (res) {
        setResult(res);
        if (res.highPriority && res.highPriority.length > 0) {
          setFeynmanTopic(res.highPriority[0]);
        }
        if (onAddXP) {
          onAddXP(25);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsAIThinking(false);
    }
  };

  // Sound Synth Functions
  const startFocusHum = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brownian noise filter (warm deep hum perfect for exam tension mitigation)
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const biquadFilter = ctx.createBiquadFilter();
      biquadFilter.type = 'lowpass';
      biquadFilter.frequency.setValueAtTime(280, ctx.currentTime);

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.06, ctx.currentTime);

      source.connect(biquadFilter);
      biquadFilter.connect(gainNode);
      gainNode.connect(ctx.destination);

      source.start(0);

      focusNoiseRef.current = { source, biquadFilter, gainNode };
      setIsFocusHumPlaying(true);
    } catch (err) {
      console.error("Failed to start Focus Hum synthesizer:", err);
    }
  };

  const stopFocusHum = () => {
    try {
      if (focusNoiseRef.current) {
        if (focusNoiseRef.current.source) {
          focusNoiseRef.current.source.stop();
        }
        focusNoiseRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    } catch (e) {}
    setIsFocusHumPlaying(false);
  };

  const toggleFocusHum = () => {
    if (isFocusHumPlaying) {
      stopFocusHum();
    } else {
      startFocusHum();
    }
  };

  // Breathing Box exercises
  const handleStartBreathing = () => {
    if (breathIntervalRef.current) clearInterval(breathIntervalRef.current);
    
    setBreathPhase('inhale');
    setBreathTimer(4);

    let currentPhase: 'inhale' | 'hold' | 'exhale' = 'inhale';
    let count = 4;

    breathIntervalRef.current = setInterval(() => {
      count--;
      if (count <= 0) {
        if (currentPhase === 'inhale') {
          currentPhase = 'hold';
          count = 4;
          setBreathPhase('hold');
        } else if (currentPhase === 'hold') {
          currentPhase = 'exhale';
          count = 4;
          setBreathPhase('exhale');
        } else {
          currentPhase = 'inhale';
          count = 4;
          setBreathPhase('inhale');
        }
      }
      setBreathTimer(count);
    }, 1000);
  };

  const handleStopBreathing = () => {
    if (breathIntervalRef.current) {
      clearInterval(breathIntervalRef.current);
      breathIntervalRef.current = null;
    }
    setBreathPhase('idle');
    setBreathTimer(0);
  };

  // Toggle checklist tasks and compute live Panic Index
  const toggleChapterComplete = (chapter: string) => {
    const isNowDone = !completedChapters[chapter];
    setCompletedChapters(prev => ({
      ...prev,
      [chapter]: isNowDone
    }));

    if (isNowDone && onAddXP) {
      onAddXP(10);
    }
  };

  const getUncompletedCount = () => {
    return activeChapters.filter(c => !completedChapters[c]).length;
  };

  const getPanicScore = () => {
    if (activeChapters.length === 0) return 85;
    
    const uncompletedCount = getUncompletedCount();
    if (uncompletedCount === 0) return 0;

    const numericDays = parseInt(daysLeft, 10) || 3;
    const daysFactor = numericDays <= 1 ? 1.6 : numericDays <= 3 ? 1.3 : numericDays <= 5 ? 1.0 : 0.7;

    const basePanic = (uncompletedCount / activeChapters.length) * 80;
    return Math.min(100, Math.max(12, Math.round(basePanic * daysFactor)));
  };

  const getPanicLevelDetails = (score: number) => {
    if (score === 0) {
      return { 
        title: 'Zero Panic Mode', 
        color: 'text-emerald-500 bg-emerald-50 border-emerald-200', 
        barColor: 'bg-emerald-500', 
        desc: 'All target syllabus chapters completed! You are fully locked & loaded for this exam.' 
      };
    }
    if (score < 30) {
      return { 
        title: 'Cool Mind Blue', 
        color: 'text-sky-600 bg-sky-50 border-sky-200', 
        barColor: 'bg-sky-500', 
        desc: 'Highly controlled revision. Finish your final outstanding priorities to hit absolute peak.' 
      };
    }
    if (score < 60) {
      return { 
        title: 'Moderate Alert', 
        color: 'text-orange-600 bg-orange-50 border-orange-200', 
        barColor: 'bg-orange-500', 
        desc: 'A few chapters remaining, but fully within smart study budgets. Use skipping wisely.' 
      };
    }
    return { 
      title: 'CRITICAL OVERLOAD', 
      color: 'text-red-600 bg-red-50 border-red-200 animate-pulse', 
      barColor: 'bg-red-600', 
      desc: 'Extremely high time pressure! Do not freeze. Focus ONLY on priority metrics and safe skips.' 
    };
  };

  // Feynman Check submit
  const handleFeynmanCheck = async () => {
    if (!feynmanTopic || !feynmanExplanation.trim()) return;
    setIsFeynmanChecking(true);
    setFeynmanResult(null);
    try {
      const res = await scoreTeachToLearn(feynmanTopic, feynmanExplanation, profile?.gradeLevel || 'Grade 9');
      if (res) {
        setFeynmanResult(res);
        if (onAddXP && res.score > 55) {
          onAddXP(Math.round(res.score / 2));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsFeynmanChecking(false);
    }
  };

  if (!isOpen) return null;

  const currentPanicScore = getPanicScore();
  const panicDetails = getPanicLevelDetails(currentPanicScore);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 select-none">
      {/* Premium dark backdrop */}
      <div 
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-md" 
        onClick={onClose}
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.97, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 15 }}
        className="relative bg-white w-full max-w-6xl rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[92vh]"
      >
        {/* Active Top Gradient Strip */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 via-rose-500 to-orange-500 z-50"></div>

        {/* High contrast visual header */}
        <div className="relative p-5 sm:p-6 bg-slate-950 text-white shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-red-950/30 to-slate-950 opacity-95 z-0" />
          
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-red-650/10 border border-red-550/20 flex items-center justify-center shadow-md animate-pulse">
                <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-mono font-black uppercase text-red-400 tracking-[0.3em]">REMEDIATION COGNITIVE CENTER</span>
                  {isFocusHumPlaying && (
                    <span className="bg-emerald-500 text-emerald-950 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                      <Volume2 className="w-2.5 h-2.5" /> Noise hum active
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-2xl font-black tracking-tight uppercase flex items-center gap-2">
                  <span>Exam Panic Mode</span>
                  <span className="text-red-500 text-xs sm:text-sm italic font-medium lowercase">v2.5 optimized</span>
                </h2>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Live Web Audio focus hum button in header */}
              <button
                onClick={toggleFocusHum}
                className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                  isFocusHumPlaying 
                    ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                    : 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
                }`}
                title="Synthesize organic background noise to dissolve pressure & distraction"
              >
                {isFocusHumPlaying ? <Volume2 className="w-3.5 h-3.5 animate-bounce" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>Focus Hum</span>
              </button>

              <button 
                onClick={onClose}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all border border-white/10"
              >
                <X className="w-4 h-4 sm:w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Content Box */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 bg-slate-50/50">
          
          {/* Main Formulation Inputs - always visible at top */}
          <form onSubmit={handlePanicExecution} className="bg-white p-4.5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] font-mono uppercase tracking-widest font-black text-slate-400 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-400" /> Leftover Syllabus Chapters & Tough Topics
                  </label>
                  <span className="text-[8px] font-bold text-slate-400">Separate topics with commas</span>
                </div>
                <textarea
                  rows={2}
                  value={chapters}
                  onChange={(e) => setChapters(e.target.value)}
                  className="w-full text-xs p-3 border border-slate-200 bg-slate-50/30 rounded-xl font-bold outline-none focus:bg-white focus:border-red-400 transition-all text-slate-900 resize-none leading-relaxed"
                  placeholder="e.g. Chemical formulas, Quadratic equations, Cold War dates, Mitosis stages"
                />
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-widest font-black text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Count Down: Total Time Left
                </label>
                <select
                  value={daysLeft}
                  onChange={(e) => setDaysLeft(e.target.value)}
                  className="w-full text-xs p-3 border border-slate-200 bg-slate-50/30 rounded-xl font-black outline-none focus:bg-white focus:border-red-400 transition-all text-slate-900"
                >
                  <option value="1 day">1 Day Left (Extreme Emergency!)</option>
                  <option value="2 days">2 Days Left (Red Warning)</option>
                  <option value="3 days">3 Days Left (Moderate Tension)</option>
                  <option value="5 days">5 Days Left (Revision Buffer)</option>
                  <option value="7 days">1 Week Remaining</option>
                  <option value="14 days">2 Weeks Remaining</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 border-t border-slate-100">
              <p className="text-[10px] text-slate-400 font-bold leading-normal max-w-xl">
                Activate Cognitive Remediation: Gemini will filter peripheral noise, prioritize high-value syllabus weights, recommend tactical skips, and map a day-by-day survival route.
              </p>
              <button
                type="submit"
                disabled={isAIThinking || !chapters.trim()}
                className="w-full sm:w-auto px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-sm shrink-0 cursor-pointer"
              >
                {isAIThinking ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing Crisis Syllabus...</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-3.5 h-3.5 text-white active-bounce" />
                    <span>Compute Strategic Survival Plan</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* AI Thinking Screen */}
          <AnimatePresence mode="wait">
            {isAIThinking && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="py-16 text-center space-y-4 bg-white border border-slate-200/80 rounded-3xl shadow-sm"
              >
                <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-red-500 rounded-full border-t-transparent animate-spin"></div>
                  <ShieldAlert className="w-6 h-6 text-red-500 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-mono tracking-widest uppercase font-black text-red-700">Recalibrating Cognitive Budgets...</div>
                  <p className="text-xs text-slate-400 font-medium max-w-sm mx-auto px-4">
                    Drafting realistic emergency modules, analyzing potential exam distributions, and estimating maximum score potential...
                  </p>
                </div>
              </motion.div>
            )}

            {/* Main Interactive Plan Dashboard */}
            {result && !isAIThinking && (
              <motion.div 
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-5"
              >
                {/* LEFT SIDEBAR: Panic Monitor, Calibration, Box Breathing */}
                <div className="lg:col-span-4 space-y-5">
                  
                  {/* Live Panic Index Dial */}
                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex justify-between items-center">
                      <h4 className="text-[10px] font-mono font-black uppercase text-slate-400 tracking-wider">Live Stress Analytics</h4>
                      <span className="text-[9px] font-black uppercase tracking-wider bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-mono">
                        Panic Index: {currentPanicScore}%
                      </span>
                    </div>

                    {/* Panic Dial Visual */}
                    <div className="space-y-3">
                      <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden flex">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${currentPanicScore}%` }}
                          transition={{ duration: 0.5 }}
                          className={`h-full ${panicDetails.barColor}`}
                        />
                      </div>
                      
                      <div className={`p-4 rounded-2xl border ${panicDetails.color} space-y-1 transition-all duration-300`}>
                        <h5 className="text-xs font-black uppercase tracking-wide flex items-center gap-1.5">
                          <Activity className="w-3.5 h-3.5" />
                          {panicDetails.title}
                        </h5>
                        <p className="text-[11px] leading-relaxed font-semibold">
                          {panicDetails.desc}
                        </p>
                      </div>
                    </div>

                    {/* Interactive Completion Checklist */}
                    {activeChapters.length > 0 && (
                      <div className="space-y-2.5 pt-3 border-t border-slate-100">
                        <div className="flex justify-between items-center text-[10px] font-mono font-black text-slate-400">
                          <span>YOUR REVISION CHECKLIST</span>
                          <span>{activeChapters.filter(c => completedChapters[c]).length}/{activeChapters.length} DONE</span>
                        </div>

                        <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                          {activeChapters.map((ch, idx) => (
                            <button
                              key={idx}
                              onClick={() => toggleChapterComplete(ch)}
                              className={`w-full text-left p-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-3 transition-all ${
                                completedChapters[ch]
                                  ? 'bg-emerald-50/70 border-emerald-200/60 text-emerald-800 line-through'
                                  : 'bg-slate-50 border-slate-200/60 hover:bg-slate-100/70 text-slate-800'
                              }`}
                            >
                              <span className="truncate">{ch}</span>
                              <div className={`w-4.5 h-4.5 rounded-md border shrink-0 flex items-center justify-center transition-all ${
                                completedChapters[ch]
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}>
                                {completedChapters[ch] && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </button>
                          ))}
                        </div>
                        <p className="text-[9px] text-slate-400 font-medium italic text-center">
                          Ticking off completed chapters lowers your Panic Index and adds <strong>+10 XP</strong>!
                        </p>
                      </div>
                    )}
                  </div>

                  {/* ANXIETY RESCUE CHAMBER: Deep Box Breathing */}
                  <div className="bg-slate-950 text-white p-5 rounded-3xl border border-slate-900 shadow-lg relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/20 to-slate-950 opacity-90 z-0" />
                    
                    <div className="relative z-10 space-y-4">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5">
                          <Heart className="w-4 h-4 text-rose-500 animate-pulse" />
                          <h4 className="text-[10px] font-mono font-black uppercase text-slate-400 tracking-wider">Anxiety Relief Chamber</h4>
                        </div>
                        {breathPhase !== 'idle' && (
                          <button 
                            onClick={handleStopBreathing}
                            className="text-[9px] font-black uppercase text-rose-400 hover:text-rose-300"
                          >
                            Stop Exercise
                          </button>
                        )}
                      </div>

                      {breathPhase === 'idle' ? (
                        <div className="text-center py-4 space-y-3">
                          <p className="text-[11px] text-slate-300 font-medium max-w-xs mx-auto">
                            Panicked minds lack clean oxygen. Start a scientifically proven 4-second box breathing cycle to down-regulate your nervous system in 10 seconds.
                          </p>
                          <button
                            onClick={handleStartBreathing}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-505 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
                          >
                            Begin Calm Breathing
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-2 space-y-4 text-center">
                          {/* Animated Breathing Circle */}
                          <div className="relative w-28 h-28 flex items-center justify-center">
                            <motion.div 
                              animate={{ 
                                scale: breathPhase === 'inhale' ? 1.45 : breathPhase === 'hold' ? 1.5 : 1.0,
                                backgroundColor: breathPhase === 'inhale' ? 'rgba(79, 70, 229, 0.25)' : breathPhase === 'hold' ? 'rgba(234, 179, 8, 0.25)' : 'rgba(244, 63, 94, 0.25)',
                                borderColor: breathPhase === 'inhale' ? '#4f46e5' : breathPhase === 'hold' ? '#eab308' : '#f43f5e'
                              }}
                              transition={{ duration: 4, ease: 'linear' }}
                              className="absolute inset-0 rounded-full border-2"
                            />
                            
                            <div className="z-10">
                              <span className="text-[10px] font-mono font-black uppercase tracking-widest block text-slate-400">
                                {breathPhase}
                              </span>
                              <span className="text-2xl font-black font-mono">
                                {breathTimer}s
                              </span>
                            </div>
                          </div>

                          <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider">
                            {breathPhase === 'inhale' && "Slowly breathe deep into your stomach..."}
                            {breathPhase === 'hold' && "Hold... allow carbon-dioxide calibration..."}
                            {breathPhase === 'exhale' && "Let the breath rush out smoothly..."}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Offline-safe Focus Audio Synth in sidebar */}
                  <div className="bg-white p-4.5 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <h5 className="text-[10px] font-black uppercase text-slate-900 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-indigo-600" />
                        Acoustic Focus Generator
                      </h5>
                      <p className="text-[9px] text-slate-400 font-semibold leading-normal">
                        Warm synthetic brown noise blocks peripheral visual & acoustic clutter.
                      </p>
                    </div>
                    
                    <button
                      onClick={toggleFocusHum}
                      className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 transition-all border ${
                        isFocusHumPlaying
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                      }`}
                    >
                      {isFocusHumPlaying ? "Active" : "Play"}
                    </button>
                  </div>

                </div>

                {/* RIGHT COLUMN: The Strategic Action Center & Day Routine */}
                <div className="lg:col-span-8 space-y-5">
                  
                  {/* predicted grade outcome banner */}
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5 bg-red-50/20 border-b border-rose-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-mono font-black text-red-700 uppercase tracking-widest block">AI Predicted Survival Grade</span>
                        <h4 className="text-sm font-black text-slate-900 uppercase">Strategic Remediation Output</h4>
                      </div>
                      <div className="bg-red-100/70 border border-red-200/50 px-4 py-2 rounded-2xl shrink-0 text-center flex items-center gap-2">
                        <Award className="w-5 h-5 text-red-600 shrink-0" />
                        <div className="text-left">
                          <span className="text-[7px] font-mono font-black text-red-800 block uppercase tracking-wider">Estimated Score Projection</span>
                          <span className="text-xs sm:text-sm font-black text-red-700">
                            {result.scoreRange}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Timeline & Skips Grid */}
                    <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
                      
                      {/* Left: Day routine timeline parser */}
                      <div className="md:col-span-7 space-y-3.5">
                        <h5 className="font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5 text-xs text-indigo-900">
                          <Calendar className="w-4 h-4 text-indigo-500" /> Day-by-Day Survival Schedule
                        </h5>
                        
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 leading-relaxed text-slate-700 overflow-y-auto max-h-[320px] font-medium text-xs space-y-3">
                          {/* Parse the plain text day-by-day plan to show it elegantly */}
                          {result.emergencyPlan ? (
                            result.emergencyPlan.split('\n').map((line, lIdx) => {
                              const isDayHeader = line.toLowerCase().includes('day ') || line.trim().startsWith('- **') || line.trim().startsWith('**Day');
                              if (isDayHeader && line.trim()) {
                                return (
                                  <div key={lIdx} className="font-black text-slate-900 border-b border-slate-200/60 pb-1 pt-2 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                                    <span className="w-2 h-2 rounded-full bg-red-500 inline-block animate-pulse shrink-0" />
                                    {line.replace(/\*|-/g, '').trim()}
                                  </div>
                                );
                              }
                              return (
                                <p key={lIdx} className={`pl-3 text-[11px] leading-relaxed text-slate-650 ${line.trim() ? 'my-1' : ''}`}>
                                  {line.replace(/^- /, '• ').trim()}
                                </p>
                              );
                            })
                          ) : (
                            <p className="text-slate-400 italic">No plan formulated.</p>
                          )}
                        </div>
                      </div>

                      {/* Right: Priorities and Skips */}
                      <div className="md:col-span-5 space-y-4">
                        {/* High Priority topics */}
                        <div className="p-4 rounded-2xl bg-orange-55/30 border border-orange-100 space-y-2.5">
                          <h6 className="font-black text-orange-950 uppercase text-[9px] tracking-wider flex items-center gap-1 pb-1.5 border-b border-orange-100/50">
                            <Flame className="w-3.5 h-3.5 text-orange-600 animate-pulse" /> High-Value Targets
                          </h6>
                          <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                            {result.highPriority?.map((item, idx) => (
                              <div key={idx} className="p-2 bg-white rounded-xl border border-orange-100/75 flex items-center justify-between gap-2 text-[10px] font-bold">
                                <span className="truncate">{item}</span>
                                <span className="text-[8px] bg-orange-100 text-orange-850 px-1.5 py-0.5 rounded-full font-black uppercase font-mono tracking-wider shrink-0">Focus</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Safe misses */}
                        <div className="p-4 rounded-2xl bg-emerald-55/30 border border-emerald-100 space-y-2.5">
                          <h6 className="font-black text-emerald-950 uppercase text-[9px] tracking-wider flex items-center gap-1 pb-1.5 border-b border-emerald-100/50">
                            <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" /> Strategic Skips (Low weights)
                          </h6>
                          <div className="space-y-1.5 text-slate-700 font-bold text-[10px]">
                            {result.safeToSkip?.map((item, idx) => (
                              <div key={idx} className="flex gap-1.5 items-center bg-white/70 px-2.5 py-1.5 rounded-xl border border-emerald-100/40 text-slate-600">
                                <span className="text-emerald-600 font-black">✔</span>
                                <span className="truncate">{item}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* COGNITIVE MICRO-LAUNCHERS: Transform suggestions into instant micro-sessions! */}
                  <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-rose-500" /> Micro-Study Action Terminal
                        </h4>
                        <p className="text-[9px] text-slate-400 font-semibold leading-normal">
                          Launch lightweight study sprints directly for your high-priority target chapters.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {result.highPriority?.slice(0, 2).map((priorityTopic, pIdx) => (
                        <div key={pIdx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 flex flex-col justify-between gap-3.5">
                          <div className="space-y-1">
                            <div className="text-[8px] font-mono font-black text-indigo-600 uppercase tracking-widest">TARGET CHAPTER {pIdx + 1}</div>
                            <h5 className="text-xs font-black text-slate-900 truncate">{priorityTopic}</h5>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {onTriggerQuiz && (
                              <button
                                onClick={() => onTriggerQuiz(priorityTopic)}
                                className="px-2.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1"
                              >
                                <HelpCircle className="w-3 h-3 shrink-0" /> Fast Quiz
                              </button>
                            )}
                            {onTriggerExplainer && (
                              <button
                                onClick={() => onTriggerExplainer(priorityTopic)}
                                className="px-2.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1"
                              >
                                <BookOpen className="w-3 h-3 shrink-0" /> Study Deck
                              </button>
                            )}
                            {onTriggerFlashcards && (
                              <button
                                onClick={() => onTriggerFlashcards(priorityTopic)}
                                className="px-2.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 border border-rose-100"
                              >
                                <Layers className="w-3 h-3 shrink-0" /> Cards
                              </button>
                            )}
                            {onTriggerWorksheet && (
                              <button
                                onClick={() => onTriggerWorksheet(priorityTopic)}
                                className="px-2.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1"
                              >
                                <Check className="w-3 h-3 shrink-0" /> Worksheet
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* INLINE FEYNMAN METHOD CHALLENGE: Teach To Learn Classroom */}
                  <div className="bg-indigo-50/30 border border-indigo-100 rounded-3xl p-5 space-y-4">
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-0.5">
                        <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                          <Award className="w-4.5 h-4.5 text-indigo-600" /> Feynman Method Challenge
                        </h4>
                        <p className="text-[10px] text-indigo-850 leading-relaxed font-semibold">
                          The absolute fastest way to master a tough topic is to explain it in simple terms. Select any target chapter and explain it; our AI will analyze your cognitive gaps!
                        </p>
                      </div>
                      <span className="text-[8px] bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded-full font-black uppercase shrink-0 font-mono tracking-wider">
                        Active Recall
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5 space-y-1">
                        <label className="text-[8px] font-mono uppercase tracking-widest font-black text-indigo-600">Chapter/Topic to Explain</label>
                        <select
                          value={feynmanTopic}
                          onChange={(e) => {
                            setFeynmanTopic(e.target.value);
                            setFeynmanResult(null);
                          }}
                          className="w-full text-xs p-2.5 border border-indigo-150 bg-white rounded-xl font-bold outline-none text-indigo-950"
                        >
                          <option value="">-- Select Chapter --</option>
                          {result.highPriority?.map((item, idx) => (
                            <option key={idx} value={item}>{item}</option>
                          ))}
                          {activeChapters.map((item, idx) => (
                            <option key={`ch-${idx}`} value={item}>{item}</option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-7 space-y-1">
                        <label className="text-[8px] font-mono uppercase tracking-widest font-black text-indigo-600">Your explanation in simple terms</label>
                        <textarea
                          rows={2}
                          value={feynmanExplanation}
                          onChange={(e) => setFeynmanExplanation(e.target.value)}
                          className="w-full text-xs p-2.5 border border-indigo-150 bg-white rounded-xl font-bold outline-none text-indigo-950 resize-none leading-relaxed"
                          placeholder="e.g. Quadratic factors find values where y is 0. We can split terms or use the formula..."
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        onClick={handleFeynmanCheck}
                        disabled={isFeynmanChecking || !feynmanTopic || !feynmanExplanation.trim()}
                        className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer shadow-sm shadow-indigo-100"
                      >
                        {isFeynmanChecking ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Checking Comprehension...</span>
                          </>
                        ) : (
                          <>
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span>Validate My Understanding</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Feynman Results Block */}
                    <AnimatePresence>
                      {feynmanResult && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-white p-4.5 rounded-2xl border border-indigo-100/70 shadow-sm space-y-3.5 text-xs text-slate-800"
                        >
                          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                            <div className="space-y-0.5">
                              <span className="text-[8px] font-mono font-black text-indigo-700 uppercase tracking-widest">Feynman Validation Score</span>
                              <h5 className="font-black text-slate-900 uppercase">Comprehension feedback</h5>
                            </div>
                            <div className="bg-indigo-50 border border-indigo-100 px-4 py-2 rounded-xl text-center">
                              <span className="text-[7px] font-mono font-black text-indigo-850 block uppercase tracking-wider">Concept Score</span>
                              <span className="text-sm font-black text-indigo-700 font-mono">
                                {feynmanResult.score}%
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Missing Concepts */}
                            <div className="p-3 rounded-xl bg-orange-50/50 border border-orange-100 space-y-1.5">
                              <h6 className="font-black text-orange-900 uppercase text-[8px] tracking-wider flex items-center gap-1 pb-1 border-b border-orange-100/55">
                                <AlertOctagon className="w-3.5 h-3.5 text-orange-600" /> Key Missing Concept Markers
                              </h6>
                              <ul className="space-y-1 text-slate-700 font-bold text-[10px]">
                                {feynmanResult.missingConcepts && feynmanResult.missingConcepts.length > 0 ? (
                                  feynmanResult.missingConcepts.map((item: string, idx: number) => (
                                    <li key={idx} className="flex gap-1.5 items-start">
                                      <span className="text-orange-600">•</span>
                                      <span>{item}</span>
                                    </li>
                                  ))
                                ) : (
                                  <li className="text-emerald-700 flex gap-1.5 items-center">
                                    <Check className="w-3.5 h-3.5" /> No critical gaps found! Excellent!
                                  </li>
                                )}
                              </ul>
                            </div>

                            {/* Suggestions */}
                            <div className="p-3 rounded-xl bg-indigo-50/40 border border-indigo-100 space-y-1.5">
                              <h6 className="font-black text-indigo-900 uppercase text-[8px] tracking-wider flex items-center gap-1 pb-1 border-b border-indigo-100/55">
                                <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Tactical Study Recommendations
                              </h6>
                              <ul className="space-y-1 text-slate-650 font-semibold text-[10px] leading-relaxed">
                                {feynmanResult.suggestions?.map((item: string, idx: number) => (
                                  <li key={idx} className="flex gap-1.5 items-start">
                                    <span className="text-indigo-600">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-[10px] font-bold">
                            <Trophy className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              {feynmanResult.score > 75 
                                ? `Phenomenal understanding! Awarded +${Math.round(feynmanResult.score / 2)} XP to Student Profile.` 
                                : "A nice attempt! Keep clarifying terms to secure those valuable marks."}
                            </span>
                          </div>

                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                </div>

              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </motion.div>
    </div>
  );
};

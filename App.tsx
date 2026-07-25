
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Message, Quiz, Worksheet, ChatSession, FlashcardSet, ScoreRecord, Video, StudentProfile, MessageAttachment, ChapterExplainer, ExamPaper } from './types';
import { sendMessageToAI, generateQuiz, generateWorksheet, generateFlashcards, generateChapterExplainer, generateWordScramble, generateHangman, sendMessageStream, extractSubjectFromText, generateFullExamPaper } from './services/geminiService';
import ChatMessage from './components/ChatMessage';
import LoadingSpinner from './components/LoadingSpinner';
import QuizModal from './components/QuizModal';
import WorksheetModal from './components/WorksheetModal';
import FeedbackModal from './components/FeedbackModal';
import HistoryPanel from './components/HistoryPanel';
import FlashcardModal from './components/FlashcardModal';
import TopicSelectionModal from './components/TopicSelectionModal';
import ChapterExplainerModal from './components/ChapterExplainerModal';
import ScoresModal from './components/ScoresModal';
import RoleSelection from './components/RoleSelection';
import TeacherPortal from './components/TeacherPortal';
import TeacherAuth from './components/TeacherAuth';
import StudentAuth from './components/StudentAuth';
import VideoLibraryModal from './components/VideoLibraryModal';
import Logo from './components/Logo';
import LiveVoiceOverlay from './components/LiveVoiceOverlay';
import StreakModal from './components/StreakModal';
import TermsModal from './components/TermsModal';
import StudyLabModal from './components/StudyLabModal';
import DailyRewardsModal from './components/DailyRewardsModal';
import PodcastModal from './components/PodcastModal';
import { MemoryModal } from './components/MemoryModal';
import { ExamPanicModal } from './components/ExamPanicModal';
import { ExamPaperModal } from './components/ExamPaperModal';
import { GoogleClassroomModal } from './components/GoogleClassroomModal';
import { getOfflineAcademicResponse } from './utils/offlineAcademicEngine';
import { ADMIN_EMAIL } from './constants';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { Dog, Heart, Paperclip, Mic, X, Volume2, Zap, Briefcase, FileText, Gift, GraduationCap } from 'lucide-react';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error?.message || "");
        if (parsed.error && parsed.error.includes("insufficient permissions")) {
          errorMessage = "Access Denied: You don't have permission to perform this action. The system has been notified.";
        }
      } catch (e) {
        errorMessage = this.state.error?.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white/5 backdrop-blur-xl p-8 rounded-[2rem] border border-white/10">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-black text-white uppercase tracking-tighter mb-2">System Error</h2>
            <p className="text-slate-400 text-sm mb-6">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-500 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const getSessionsKey = (email: string) => `xeloStudySessions_${email.toLowerCase().trim()}`;
const getScoresKey = (email: string) => `xeloStudyScores_${email.toLowerCase().trim()}`;
const getProfileKey = (email: string) => `xeloStudyProfile_${email.toLowerCase().trim()}`;
const STUDENTS_KEY = 'xeloStudyStudents';

const FESTIVALS = [
    { date: '01-01', name: 'New Year', theme: 'theme_midnight' },
    { date: '01-14', name: 'Makar Sankranti', theme: 'theme_sunset' },
    { date: '01-19', name: 'MLK Day', theme: 'theme_nature' },
    { date: '01-22', name: 'Vasant Panchami', theme: 'theme_gold' },
    { date: '01-25', name: 'Burns Night', theme: 'theme_nature' },
    { date: '01-26', name: 'Republic Day', theme: 'theme_nature' },
    { date: '02-14', name: 'Valentine\'s Day', theme: 'theme_candy' },
    { date: '02-15', name: 'Maha Shivaratri', theme: 'theme_midnight' },
    { date: '02-16', name: 'Presidents\' Day', theme: 'theme_nature' },
    { date: '03-03', name: 'Holi', theme: 'theme_neon' },
    { date: '03-17', name: 'St Patrick\'s Day', theme: 'theme_nature' },
    { date: '03-20', name: 'Eid al-Fitr', theme: 'theme_gold' },
    { date: '03-27', name: 'Ram Navami', theme: 'theme_gold' },
    { date: '03-31', name: 'Mahavir Jayanti', theme: 'theme_nature' },
    { date: '04-03', name: 'Good Friday', theme: 'theme_nature' },
    { date: '04-06', name: 'Easter Monday', theme: 'theme_candy' },
    { date: '04-14', name: 'Ambedkar Jayanti', theme: 'theme_nature' },
    { date: '05-01', name: 'Buddha Purnima', theme: 'theme_nature' },
    { date: '05-04', name: 'Early May Bank Holiday', theme: 'theme_nature' },
    { date: '05-10', name: 'Mother\'s Day', theme: 'theme_candy' },
    { date: '05-25', name: 'Memorial Day / Spring Bank Holiday', theme: 'theme_nature' },
    { date: '05-27', name: 'Eid al-Adha', theme: 'theme_gold' },
    { date: '06-19', name: 'Juneteenth', theme: 'theme_nature' },
    { date: '06-21', name: 'Father\'s Day', theme: 'theme_nature' },
    { date: '07-04', name: 'Independence Day (US)', theme: 'theme_sunset' },
    { date: '07-12', name: 'Battle of the Boyne', theme: 'theme_nature' },
    { date: '07-16', name: 'Muharram', theme: 'theme_midnight' },
    { date: '08-15', name: 'Independence Day (IN)', theme: 'theme_nature' },
    { date: '08-28', name: 'Raksha Bandhan', theme: 'theme_gold' },
    { date: '08-31', name: 'Summer Bank Holiday', theme: 'theme_sunset' },
    { date: '09-04', name: 'Janmashtami', theme: 'theme_gold' },
    { date: '09-05', name: 'Teachers Day', theme: 'theme_nature' },
    { date: '09-07', name: 'Labor Day', theme: 'theme_nature' },
    { date: '10-02', name: 'Gandhi Jayanti', theme: 'theme_nature' },
    { date: '10-12', name: 'Columbus Day', theme: 'theme_nature' },
    { date: '10-20', name: 'Dussehra', theme: 'theme_gold' },
    { date: '10-29', name: 'Karva Chauth', theme: 'theme_gold' },
    { date: '10-31', name: 'Halloween', theme: 'theme_midnight' },
    { date: '11-08', name: 'Diwali', theme: 'theme_gold' },
    { date: '11-11', name: 'Veterans Day', theme: 'theme_nature' },
    { date: '11-24', name: 'Guru Nanak Jayanti', theme: 'theme_nature' },
    { date: '11-26', name: 'Thanksgiving', theme: 'theme_sunset' },
    { date: '11-30', name: 'St Andrew\'s Day', theme: 'theme_nature' },
    { date: '12-25', name: 'Christmas', theme: 'theme_winter' },
    { date: '12-26', name: 'Boxing Day', theme: 'theme_winter' },
];
const VIDEOS_KEY = 'xeloStudyVideos';
const CURRENT_STUDENT_KEY = 'xeloStudyCurrentStudent';
const CURRENT_TEACHER_KEY = 'xeloStudyCurrentTeacher';

export default function App() {
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(true);
  const [userRole, setUserRole] = useState<'student' | 'teacher' | null>(() => localStorage.getItem('xeloStudyUserRole') as any);
  const [currentStudentEmail, setCurrentStudentEmail] = useState<string | null>(() => localStorage.getItem(CURRENT_STUDENT_KEY));
  const [currentTeacherEmail, setCurrentTeacherEmail] = useState<string | null>(() => localStorage.getItem(CURRENT_TEACHER_KEY));
  
  const activeEmail = (
    (userRole === 'teacher' ? currentTeacherEmail : currentStudentEmail) || 
    "guest@xelo.anon"
  ).toLowerCase().trim();
  const isActuallyAdmin = ADMIN_EMAIL.map(e => e.toLowerCase()).includes(activeEmail);

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const cached = localStorage.getItem(`xeloStudySessions_${activeEmail}`);
    return cached ? JSON.parse(cached) : [];
  });
  const [videos, setVideos] = useState<Video[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(() => {
    const cached = localStorage.getItem(`xeloStudyProfile_${activeEmail}`);
    return cached ? JSON.parse(cached) : null;
  });
  const [scores, setScores] = useState<{ quiz: ScoreRecord[], worksheet: ScoreRecord[], flashcards: ScoreRecord[], notes: ScoreRecord[], chapter_explainer: ScoreRecord[] }>(() => {
    const cached = localStorage.getItem(`xeloStudyScores_${activeEmail}`);
    return cached ? JSON.parse(cached) : { quiz: [], worksheet: [], flashcards: [], notes: [], chapter_explainer: [] };
  });

  // Load profile when email changes
  useEffect(() => {
    const profileKey = `xeloStudyProfile_${activeEmail}`;
    const cachedProfile = localStorage.getItem(profileKey);
    if (cachedProfile) {
      setStudentProfile(JSON.parse(cachedProfile));
    } else if (activeEmail !== 'guest@xelo.anon') {
      // Create a default profile if it's a first-time login for an email
      const newProfile: StudentProfile = {
        name: activeEmail.split('@')[0],
        email: activeEmail,
        gradeLevel: undefined,
        streak: 1,
        lastActive: Date.now(),
        xp: 0,
        badges: [],
        unlocks: ['toolkit_plus'],
        inventory: [],
        hintCount: 2,
        streakShields: 0,
        stats: { gamesWon: 0, scramblesSolved: 0, hangmanWins: 0, matchesCompleted: 0, storiesFinished: 0 },
        achievements: [],
        notifications: []
      };
      setStudentProfile(newProfile);
      localStorage.setItem(profileKey, JSON.stringify(newProfile));
    } else {
        setStudentProfile(null);
    }

    const sessionsKey = `xeloStudySessions_${activeEmail}`;
    const cachedSessions = localStorage.getItem(sessionsKey);
    setSessions(cachedSessions ? JSON.parse(cachedSessions) : []);

    const scoresKey = `xeloStudyScores_${activeEmail}`;
    const cachedScores = localStorage.getItem(scoresKey);
    setScores(cachedScores ? JSON.parse(cachedScores) : { quiz: [], worksheet: [], flashcards: [], notes: [], chapter_explainer: [] });
  }, [activeEmail]);

  // Cache persistence
  useEffect(() => {
    if (studentProfile) {
      localStorage.setItem(`xeloStudyProfile_${activeEmail}`, JSON.stringify(studentProfile));
    }
  }, [studentProfile, activeEmail]);

  useEffect(() => {
    localStorage.setItem(`xeloStudySessions_${activeEmail}`, JSON.stringify(sessions));
  }, [sessions, activeEmail]);

  useEffect(() => {
    localStorage.setItem(`xeloStudyScores_${activeEmail}`, JSON.stringify(scores));
  }, [scores, activeEmail]);

  const [isDailyRewardsOpen, setIsDailyRewardsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPodcastOpen, setIsPodcastOpen] = useState(false);
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [isExamPanicOpen, setIsExamPanicOpen] = useState(false);
  const [isClassroomOpen, setIsClassroomOpen] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const isDraftLoading = useRef(false);

  // Load draft when session changes
  useEffect(() => {
    if (activeEmail) {
      isDraftLoading.current = true;
      const draftKey = `xeloStudyDraft_${activeEmail}_${currentSessionId || 'new'}`;
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        try {
          const { input, attachments: savedAttachments } = JSON.parse(savedDraft);
          setUserInput(input || '');
          setAttachments(savedAttachments || []);
        } catch (e) {
          console.error("Error parsing draft:", e);
        }
      } else {
        setUserInput('');
        setAttachments([]);
      }
      // Use a small timeout to ensure the save effect doesn't trigger immediately with old values
      setTimeout(() => {
        isDraftLoading.current = false;
      }, 100);
    }
  }, [activeEmail, currentSessionId]);

  // Save draft when input or attachments change
  useEffect(() => {
    if (activeEmail && !isDraftLoading.current) {
      const draftKey = `xeloStudyDraft_${activeEmail}_${currentSessionId || 'new'}`;
      if (userInput.trim() || attachments.length > 0) {
        localStorage.setItem(draftKey, JSON.stringify({ input: userInput, attachments }));
      } else {
        localStorage.removeItem(draftKey);
      }
    }
  }, [userInput, attachments, activeEmail, currentSessionId]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveVoiceEnabled, setIsLiveVoiceEnabled] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [surpriseXp, setSurpriseXp] = useState<number | null>(null);

  const studentProfileRef = useRef<StudentProfile | null>(null);
  useEffect(() => {
    studentProfileRef.current = studentProfile;
  }, [studentProfile]);

  const toDateStr = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const handleClaimDailyReward = (xpAmount: number, holidayTheme?: string) => {
    if (!studentProfile) return;
    
    const today = new Date();
    const dateStr = toDateStr(today);
    const lastActive = studentProfile.lastActive || 0;
    const lastActiveDate = toDateStr(new Date(lastActive));
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toDateStr(yesterday);

    let newStreak = studentProfile.streak || 0;
    let shieldsLeft = studentProfile.streakShields || 0;

    if (lastActiveDate === yesterdayStr) {
        newStreak += 1;
    } else if (lastActiveDate !== dateStr) {
        if (shieldsLeft > 0) {
            shieldsLeft -= 1;
            addNotification("Streak Shield Used! Your streak is safe.", 'info');
        } else {
            newStreak = 1;
        }
    }

    const updates: Partial<StudentProfile> = {
        lastRewardClaimed: Date.now(),
        rewardHistory: [...(studentProfile.rewardHistory || []), dateStr],
        streak: newStreak,
        lastActive: Date.now(),
        streakShields: shieldsLeft,
        holidayTheme: holidayTheme || studentProfile.holidayTheme,
        lastThemeReset: dateStr
    };

    updateStudentXP(xpAmount, undefined, updates);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 5000);
    addNotification(`Daily Reward Claimed! +${xpAmount} XP`, 'info');
  };

  const updateStudentProfile = useCallback((updates: Partial<StudentProfile>) => {
    if (!activeEmail) return;
    
    const currentP = studentProfileRef.current;
    if (!currentP) return;

    const newProfile = { ...currentP, ...updates };

    if (isActuallyAdmin) {
      if (newProfile.xp < 9999999) newProfile.xp = 9999999;
    }
    
    setStudentProfile(newProfile);
    localStorage.setItem(`xeloStudyProfile_${activeEmail}`, JSON.stringify(newProfile));
  }, [activeEmail, isActuallyAdmin]);

  const [isStudying, setIsStudying] = useState(false);
  const [xpPulsing, setXpPulsing] = useState(false);


  const [notifications, setNotifications] = useState<{ id: string; message: string; type: 'info' | 'invite' | 'request'; data?: any }[]>([]);

  const addNotification = (message: string, type: 'info' | 'invite' | 'request' = 'info', data?: any) => {
    const id = Date.now().toString();
    setNotifications(prev => [...prev, { id, message, type, data }]);
    if (type === 'info') {
        setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
    }
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const prevProfileRef = useRef<StudentProfile | null>(null);

  useEffect(() => {
    if (!studentProfile) {
      prevProfileRef.current = null;
      return;
    }

    prevProfileRef.current = studentProfile;
  }, [studentProfile]);

  // Study Time Tracking removed as per user request
  const handleToggleSpeech = useCallback((_message: Message) => {}, []);

  const [isLabOpen, setIsLabOpen] = useState(false);
  const [isScoresVisible, setIsScoresVisible] = useState(false);
  const [isFeedbackVisible, setIsFeedbackVisible] = useState(false);
  const [isMentorHubVisible, setIsMentorHubVisible] = useState(false);
  const [isTopicModalVisible, setIsTopicModalVisible] = useState(false);
  const [topicModalContext, setTopicModalContext] = useState<'quiz' | 'worksheet' | 'flashcards' | null>(null);
  const [hintsUsedInSession, setHintsUsedInSession] = useState(0);
  
  const [isWorksheetVisible, setIsWorksheetVisible] = useState(false);
  const [worksheetData, setWorksheetData] = useState<Worksheet | null>(null);
  const [isQuizVisible, setIsQuizVisible] = useState(false);
  const [quizData, setQuizData] = useState<Quiz | null>(null);
  const [isFlashcardVisible, setIsFlashcardVisible] = useState(false);
  const [flashcardData, setFlashcardData] = useState<FlashcardSet | null>(null);
  const [isChapterExplainerVisible, setIsChapterExplainerVisible] = useState(false);
  const [chapterExplainerData, setChapterExplainerData] = useState<ChapterExplainer | null>(null);
  const [isExamPaperVisible, setIsExamPaperVisible] = useState(false);
  const [examPaperData, setExamPaperData] = useState<ExamPaper | null>(null);
  const [isStreakModalVisible, setIsStreakModalVisible] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const focusAudioRef = useRef<HTMLAudioElement | null>(null);
  
  const [isTermsAccepted, setIsTermsAccepted] = useState(() => localStorage.getItem('xeloStudyTermsAccepted') === 'true');
  const [isGradeSelectorOpen, setIsGradeSelectorOpen] = useState(false);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(() => window.innerWidth >= 1024);

  const { isListening, toggleListening } = useSpeechRecognition((transcript) => {
    setUserInput(prev => prev + (prev ? ' ' : '') + transcript);
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target?.result as string;
        setAttachments(prev => [...prev, {
          name: file.name,
          mimeType: file.type,
          data: base64.split(',')[1]
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const chatEndRef = useRef<HTMLDivElement>(null);

  const currentSession = useMemo(() => sessions.find(s => s.id === currentSessionId), [sessions, currentSessionId]);
  const currentMessages = useMemo(() => currentSession?.messages || [], [currentSession]);

  const handleBackToRoleSelection = useCallback(() => { 
    setUserRole(null); 
    setCurrentTeacherEmail(null); 
    localStorage.removeItem(CURRENT_TEACHER_KEY); 
    localStorage.removeItem('xeloStudyUserRole'); 
  }, []);

  const handleSwitchToStudent = useCallback((e: string) => { 
    setCurrentStudentEmail(e); 
    setUserRole('student'); 
    localStorage.setItem(CURRENT_STUDENT_KEY, e); 
    localStorage.setItem('xeloStudyUserRole', 'student'); 
  }, []);

  const liveHistoryContext = useMemo(() => 
    currentMessages.slice(-5).map(m => m.text).join(' '),
    [currentMessages]
  );
  
  const openAppPortal = useCallback((portalName: string, payload?: any) => {
    const p = (portalName || '').toLowerCase().trim();
    console.log("Xelo: Universal Portal Control Triggered ->", p, payload);

    if (p === 'quiz') {
      setTopicModalContext('quiz');
      setIsTopicModalVisible(true);
    } else if (p === 'worksheet' || p === 'task') {
      setTopicModalContext('worksheet');
      setIsTopicModalVisible(true);
    } else if (p === 'flashcards' || p === 'notes') {
      setTopicModalContext('flashcards');
      setIsTopicModalVisible(true);
    } else if (p === 'explainer' || p === 'chapter') {
      setIsChapterExplainerVisible(true);
    } else if (p === 'exampaper' || p === 'exam') {
      setIsExamPaperVisible(true);
    } else if (p === 'lab' || p === 'store' || p === 'shop') {
      setIsLabOpen(true);
    } else if (p === 'mentor' || p === 'hub' || p === 'tutors') {
      setIsMentorHubVisible(true);
    } else if (p === 'scores' || p === 'stats' || p === 'achievements') {
      setIsScoresVisible(true);
    } else if (p === 'rewards' || p === 'daily') {
      setIsDailyRewardsOpen(true);
    } else if (p === 'panic' || p === 'exam_panic') {
      setIsExamPanicOpen(true);
    } else if (p === 'podcast' || p === 'audio') {
      setIsPodcastOpen(true);
    } else if (p === 'memory' || p === 'memories') {
      setIsMemoryOpen(true);
    } else if (p === 'classroom' || p === 'google_classroom') {
      setIsClassroomOpen(true);
    } else if (p === 'teacher' || p === 'portal') {
      setUserRole('teacher');
    } else if (p === 'streak' || p === 'profile') {
      setIsStreakModalVisible(true);
    } else if (p === 'terms' || p === 'recalibration') {
      setIsTermsAccepted(false);
    } else if (p === 'grade') {
      setIsGradeSelectorOpen(true);
    } else if (p === 'feedback') {
      setIsFeedbackVisible(true);
    } else {
      addNotification(`Opened ${portalName} portal!`, 'info');
    }
  }, [addNotification]);

  const handleLiveCommand = useCallback((cmd: any) => {
    console.log("Live Voice Command:", cmd);
    if (!cmd) return;
    const action = typeof cmd === 'string' ? cmd : cmd.action;
    openAppPortal(action);
  }, [openAppPortal]);

  useEffect(() => {
    if (isAuthLoading) return;
    
    const init = async () => {
      try {
        const storedRole = localStorage.getItem('xeloStudyUserRole') as any;
        if (storedRole) setUserRole(storedRole);
        const globalVideos = JSON.parse(localStorage.getItem(VIDEOS_KEY) || '[]');
        setVideos(globalVideos);

        if (activeEmail) {
            const sS = localStorage.getItem(getSessionsKey(activeEmail));
            const sSc = localStorage.getItem(getScoresKey(activeEmail));
            const sP = localStorage.getItem(getProfileKey(activeEmail));
            
            if (sS) setSessions(JSON.parse(sS));
            if (sSc) setScores(JSON.parse(sSc));
            
            if (sP) {
                const parsed: StudentProfile = JSON.parse(sP);
                if (parsed.xp && parsed.xp >= 100000) {
                    parsed.xp = 0;
                }
                if (!parsed.unlocks) parsed.unlocks = [];
                if (!parsed.unlocks.includes('theme_fifa')) {
                    parsed.unlocks.push('theme_fifa');
                }
                if (!parsed.unlocks.includes('theme_xelo_pro')) {
                    parsed.unlocks.push('theme_xelo_pro');
                }
                localStorage.setItem(getProfileKey(activeEmail), JSON.stringify(parsed));
                setStudentProfile(parsed);
            } else {
                const newProfile: StudentProfile = {
                    name: "Student", 
                    nameLower: "student",
                    gradeLevel: undefined,
                    email: activeEmail, streak: 1, lastActive: Date.now(),
                    uid: activeEmail === 'guest@xelo.anon' ? 'guest' : activeEmail.split('@')[0],
                    xp: 0,
                    badges: [], unlocks: ['theme_fifa', 'theme_xelo_pro'], inventory: [], hintCount: 2, streakShields: 0,
                    workshopItems: [],
                    stats: { gamesWon: 0, scramblesSolved: 0, hangmanWins: 0, matchesCompleted: 0, storiesFinished: 0 },
                    achievements: [],
                    notifications: []
                };
                localStorage.setItem(getProfileKey(activeEmail), JSON.stringify(newProfile));
                setStudentProfile(newProfile);
            }
        }
      } catch (e) { console.error("Initialization error:", e); } finally { setIsInitialized(true); }
    };
    init();
  }, [activeEmail, isActuallyAdmin, isAuthLoading]);

  useEffect(() => {
    if (isFocusMode) {
        if (!focusAudioRef.current) {
            focusAudioRef.current = new Audio('https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'); // Placeholder Lo-Fi
            focusAudioRef.current.loop = true;
        }
        focusAudioRef.current.play().catch(e => console.log("Audio play blocked"));
    } else {
        focusAudioRef.current?.pause();
    }
    return () => focusAudioRef.current?.pause();
  }, [isFocusMode]);
  useEffect(() => {
    if (!studentProfile || !isInitialized) return;
    const today = new Date();
    const dateStr = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const festival = FESTIVALS.find(f => f.date === dateStr);
    
    if (festival) {
        if (studentProfile.lastFestivalApplied !== dateStr) {
            const updated = { 
                ...studentProfile, 
                holidayTheme: festival.theme,
                lastThemeReset: dateStr,
                lastFestivalApplied: dateStr
            };
            updateStudentProfile(updated);
            
            // Add a welcome message from AI about the festival
            const welcomeMsg: Message = {
                id: Date.now().toString(),
                sender: 'ai',
                text: `🎉 Happy ${festival.name}! As a special gift, I've activated the ${festival.theme.replace('theme_', '').replace('_', ' ')} theme for you today! Enjoy the holiday vibes while you study!`,
                timestamp: Date.now()
            };
            setSessions(s => s.map(sess => sess.id === currentSessionId ? { ...sess, messages: [...sess.messages, welcomeMsg] } : sess));
        }
    }
  }, [studentProfile?.lastFestivalApplied, isInitialized, activeEmail, currentSessionId]); // Optimized dependencies

  const updateStudentXP = useCallback((xpToAdd: number, record?: ScoreRecord, extraUpdates?: Partial<StudentProfile>) => {
    if (!activeEmail) {
        console.warn("XP Update skipped: No active email.");
        return;
    }

    const currentProfile = studentProfileRef.current;
    if (!currentProfile) {
        console.warn("XP Update skipped: No profile available.");
        return;
    }

    setXpPulsing(true);
    setTimeout(() => setXpPulsing(false), 1000);
    
    const newProfile = { ...currentProfile, ...extraUpdates };
    
    let finalXpToAdd = Math.round(xpToAdd);
    let hasBooster = false;
    if (newProfile.boosterUntil && newProfile.boosterUntil > Date.now()) {
        finalXpToAdd = Math.round(finalXpToAdd * (newProfile.boosterMultiplier || 2));
        hasBooster = true;
    }

    if (finalXpToAdd > 0) {
        if (hasBooster) {
            addNotification(`✨ +${finalXpToAdd} XP! (Booster Active! 🚀)`, 'info');
        } else {
            addNotification(`✨ +${finalXpToAdd} XP! Keep it up!`, 'info');
        }
    }

    const oldXp = Math.round(currentProfile.xp || 0);
    newProfile.xp = oldXp + finalXpToAdd;

    if (record && newProfile.dailyQuests) {
        newProfile.dailyQuests = newProfile.dailyQuests.map(q => {
            if (q.type === record.type && q.current < q.goal) {
                const newCurrent = q.current + 1;
                if (newCurrent === q.goal) {
                    newProfile.xp += q.reward;
                    addNotification(`🏆 Quest Complete: ${q.title}! +${q.reward} XP`, 'info');
                }
                return { ...q, current: newCurrent };
            }
            return q;
        });
    }

    if (record) {
      const type = record.type as keyof typeof scores;
      setScores(prev => ({
        ...prev,
        [type]: [record, ...(prev[type] || [])]
      }));
    }

    setStudentProfile(newProfile);
    localStorage.setItem(`xeloStudyProfile_${activeEmail}`, JSON.stringify(newProfile));
  }, [activeEmail, isActuallyAdmin]);

  const useHintToken = useCallback(() => {
    if (!studentProfile) return false;
    
    // Limit to 2 hints per session/quiz if not admin
    if (!isActuallyAdmin && hintsUsedInSession >= 2) {
        return false;
    }
    
    if (!isActuallyAdmin && studentProfile.hintCount <= 0) return false;
    
    const newCount = studentProfile.hintCount - 1;
    setHintsUsedInSession(prev => prev + 1);
    const updated = { ...studentProfile, hintCount: newCount };
    updateStudentProfile(updated);
    return true;
  }, [studentProfile, updateStudentProfile, isActuallyAdmin, hintsUsedInSession]);

  const handleUpdateMessage = useCallback((msgId: string, updates: Partial<Message>) => {
    setSessions(prev => prev.map(session => {
      if (session.id === currentSessionId) {
        return {
          ...session,
          messages: session.messages.map(m => m.id === msgId ? { ...m, ...updates } : m)
        };
      }
      return session;
    }));
  }, [currentSessionId]);

  const handleSendMessage = useCallback(async (text: string) => {
    const trimmedText = text.trim();
    console.log("handleSendMessage triggered:", { 
      text: trimmedText, 
      isLoading, 
      activeEmail, 
      currentSessionId 
    });

    if (!trimmedText) {
        console.warn("handleSendMessage: Empty text.");
        return;
    }
    if (isLoading) {
        console.warn("handleSendMessage: Already loading.");
        return;
    }
    
    // Log auth state but don't block
    if (isAuthLoading) {
        console.log("handleSendMessage: Auth still loading, proceeding anyway...");
    }

    const userMsgId = Date.now().toString();
    const aiMsgId = (Date.now() + 1).toString();
    
    // 2. Check for /open command at start of input
    if (trimmedText.toLowerCase().startsWith('/open ')) {
      const targetPortal = trimmedText.substring(6).trim();
      openAppPortal(targetPortal);

      setUserInput('');
      setAttachments([]);

      const sysUserMsg: Message = { id: userMsgId, sender: 'user', text: trimmedText, timestamp: Date.now() };
      const sysAiMsg: Message = { id: aiMsgId, sender: 'ai', text: `⚡ Activated full portal access: Opened **${targetPortal}**!`, timestamp: Date.now() };

      let sId = currentSessionId;
      if (!sId) {
        sId = Date.now().toString();
        setSessions(prev => [{ id: sId!, title: 'Portal Access', timestamp: Date.now(), messages: [sysUserMsg, sysAiMsg], role: userRole as any }, ...prev]);
        setCurrentSessionId(sId);
      } else {
        setSessions(prev => prev.map(s => s.id === sId ? { ...s, messages: [...s.messages, sysUserMsg, sysAiMsg] } : s));
      }
      return;
    }

    // 3. Prepare standard message objects
    const userMsg: Message = { 
      id: userMsgId, 
      sender: 'user', 
      text: trimmedText, 
      attachments: attachments.length > 0 ? [...attachments] : null, 
      timestamp: Date.now() 
    };
    
    const initialAiMsg: Message = { 
      id: aiMsgId, 
      sender: 'ai', 
      text: '', 
      timestamp: Date.now() 
    };

    // 2. Clear inputs
    setUserInput('');
    setAttachments([]);
    if (activeEmail) {
      const draftKey = `xeloStudyDraft_${activeEmail}_${currentSessionId || 'new'}`;
      localStorage.removeItem(draftKey);
    }
    setTopicModalContext(null);

    let sessionId = currentSessionId;
    const isNewSession = !sessionId;

    // 3. Optimistic UI Update - Add messages to the session immediately
    if (isNewSession) {
      sessionId = Date.now().toString();
      const newSession: ChatSession = { 
        id: sessionId, 
        title: trimmedText.substring(0, 30) || 'New Chat', 
        timestamp: Date.now(), 
        messages: [userMsg, initialAiMsg], 
        role: userRole as any 
      };
      setSessions(prev => [newSession, ...prev]);
      setCurrentSessionId(sessionId);
      console.log("handleSendMessage: Created new session optimistically:", sessionId);
    } else {
      setSessions(prev => prev.map(s => s.id === sessionId ? { 
        ...s, 
        messages: [...s.messages, userMsg, initialAiMsg] 
      } : s));
      console.log("handleSendMessage: Updated existing session optimistically:", sessionId);
    }

    try {
      setIsLoading(true);
      
      if (isNewSession) {
        extractSubjectFromText(trimmedText).then(subject => {
          if (subject) {
            setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: subject, subject } : s));
          }
        }).catch(() => {});
      }

      const history = (sessions.find(s => s.id === sessionId)?.messages || []).concat(userMsg);
      const stream = await sendMessageStream(trimmedText, history, userMsg.attachments || [], studentProfile || undefined);

      let fullText = '';
      let lastUpdate = Date.now();

      for await (const chunk of stream) {
          fullText += chunk.text || '';
          if (Date.now() - lastUpdate > 120) {
              setSessions(prev => prev.map(s => s.id === sessionId ? {
                  ...s,
                  messages: s.messages.map(m => m.id === aiMsgId ? { ...m, text: fullText } : m)
              } : s));
              lastUpdate = Date.now();
          }
      }
      
      setSessions(prev => prev.map(s => s.id === sessionId ? {
          ...s,
          messages: s.messages.map(m => m.id === aiMsgId ? { ...m, text: fullText } : m)
      } : s));
      
      // Parse out memory recommendations [MEMORIES: "Struggles with division", "Goal: engineer"]
      try {
        const memoryRegex = /\[MEMORIES:\s*([\s\S]*?)\]/i;
        const match = memoryRegex.exec(fullText);
        if (match && match[1]) {
          const rawMemText = match[1].trim();
          let extractedMemories: string[] = [];
          if (rawMemText.startsWith('[') && rawMemText.endsWith(']')) {
             try {
               extractedMemories = JSON.parse(rawMemText);
             } catch {
               extractedMemories = rawMemText.substring(1, rawMemText.length - 1).split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
             }
          } else {
             extractedMemories = rawMemText.split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
          }

          if (extractedMemories.length > 0) {
             const existing = studentProfile?.memories || [];
             const merged = Array.from(new Set([...existing, ...extractedMemories]))
               .filter(m => m && m.length > 2 && m.length < 150);
             updateStudentProfile({ memories: merged });
          }
        }
      } catch (e) {
        console.error("Failed to parse extracted memories:", e);
      }

      updateStudentXP(10);
    } catch (error: any) {
      console.warn("AI Study companion active in premium academic mode.");
      
      const academicReply = getOfflineAcademicResponse(trimmedText, studentProfile);
      
      const fallbackMsg: Message = {
        id: (Date.now() + 2).toString(),
        sender: 'ai',
        text: academicReply,
        timestamp: Date.now()
      };
      
      setSessions(prev => prev.map(s => s.id === sessionId ? { 
        ...s, 
        messages: [...s.messages.filter(m => m.id !== aiMsgId), fallbackMsg] 
      } : s));
      
      updateStudentXP(10);
      
    } finally {
      setIsLoading(false);
    }
  }, [currentSessionId, sessions, userRole, attachments, isLoading, activeEmail, updateStudentXP, studentProfile, handleToggleSpeech]);

  const handleLogout = () => {
    localStorage.removeItem(CURRENT_STUDENT_KEY);
    localStorage.removeItem(CURRENT_TEACHER_KEY);
    localStorage.removeItem('xeloStudyUserRole');
    setCurrentStudentEmail(null);
    setCurrentTeacherEmail(null);
    setUserRole(null);
    setStudentProfile(null);
    setSessions([]);
    setScores({ quiz: [], worksheet: [], flashcards: [], notes: [], chapter_explainer: [] });
  };

  const handleRoleSelection = (role: 'student' | 'teacher') => {
    setUserRole(role);
    localStorage.setItem('xeloStudyUserRole', role);
  };

  if (isAuthLoading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        <Logo className="h-24 w-24 animate-pulse" isAnimating={true} />
        <div className="flex flex-col items-center gap-2">
          <h2 className="text-xl font-black text-white uppercase tracking-tighter italic animate-pulse">Initializing Neural Link</h2>
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest animate-pulse">Establishing secure connection...</p>
        </div>
        <LoadingSpinner />
      </div>
    </div>
  );
  if (!isInitialized) return <div className="h-screen bg-slate-50 flex items-center justify-center"><LoadingSpinner /></div>;
  if (!userRole) return <RoleSelection onSelect={handleRoleSelection} />;
  if (userRole === 'teacher') {
    if (!currentTeacherEmail) return <TeacherAuth onLogin={e => { setCurrentTeacherEmail(e); localStorage.setItem(CURRENT_TEACHER_KEY, e); }} onBack={() => { setUserRole(null); localStorage.removeItem('xeloStudyUserRole'); }} />;
    return <TeacherPortal isAdmin={isActuallyAdmin} onBackToRoleSelection={handleBackToRoleSelection} onSwitchToStudent={handleSwitchToStudent} />;
  }
  if (!currentStudentEmail) return <StudentAuth onLogin={e => { setCurrentStudentEmail(e); localStorage.setItem(CURRENT_STUDENT_KEY, e); }} onBack={() => { setUserRole(null); localStorage.removeItem('xeloStudyUserRole'); }} />;
  if (!isTermsAccepted) return <TermsModal onAccept={() => { setIsTermsAccepted(true); localStorage.setItem('xeloStudyTermsAccepted', 'true'); }} showAcceptButton={true} />;

  // Required Grade Selection Modal
  if (studentProfile && !studentProfile.gradeLevel) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex items-center justify-center p-4 z-[9999] overflow-y-auto font-sans">
        <div className="bg-slate-900 border-2 border-indigo-500/30 text-white rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl text-center space-y-6 animate-pop-in">
          <div className="w-20 h-20 bg-indigo-600/20 text-indigo-400 rounded-3xl flex items-center justify-center text-4xl mx-auto shadow-inner animate-bounce">
            🎓
          </div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight text-white">Target Academic Grade</h2>
            <p className="text-indigo-200/50 font-bold uppercase tracking-widest text-[9px] mt-2 leading-relaxed">A grade is required to automatically calibrate and align customized study resources</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
            {['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Undergrad'].map((g) => (
              <button
                key={g}
                onClick={() => {
                  const updatedProfile = { ...studentProfile, gradeLevel: g };
                  setStudentProfile(updatedProfile);
                  localStorage.setItem(`xeloStudyProfile_${activeEmail}`, JSON.stringify(updatedProfile));
                  addNotification(`Academic Grade successfully calibrated to ${g}!`, 'info');
                }}
                className="py-3 px-4 bg-white/5 hover:bg-indigo-600 hover:text-white hover:scale-105 active:scale-95 rounded-2xl font-black uppercase tracking-wider text-[10px] transition-all border border-white/10"
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const handleUpdateTheme = (themeId: string) => {
    if (!studentProfile) return;
    // If they manually select a theme, we clear the holidayTheme to let their choice win
    updateStudentProfile({ 
        ...studentProfile, 
        activeTheme: themeId,
        holidayTheme: undefined 
    });
    addNotification(`Theme updated to ${themeId.replace('theme_', '').toUpperCase()}`, 'info');
  };

  return (
    <ErrorBoundary>
    <div className={`flex h-screen font-sans overflow-hidden themed-app transition-all duration-1000 ${
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_dark_matter' ? 'theme-dark-matter bg-slate-900' : 
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_cyber_neon' ? 'theme-cyber-neon bg-black' : 
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_sunset' ? 'theme-sunset bg-orange-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_ocean' ? 'theme-ocean bg-cyan-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_forest' ? 'theme-forest bg-emerald-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_midnight' ? 'theme-midnight bg-indigo-950' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_gold' ? 'theme-gold bg-amber-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_retro' ? 'theme-retro bg-rose-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_minimal' ? 'theme-minimal bg-white' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_lavender' ? 'theme-lavender bg-purple-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_matrix' ? 'theme-matrix bg-black' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_vaporwave' ? 'theme-vaporwave bg-fuchsia-50' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_steampunk' ? 'theme-steampunk bg-stone-100' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_glitch' ? 'theme-glitch bg-slate-100' :
        (studentProfile?.holidayTheme || studentProfile?.activeTheme || 'theme_xelo_pro') === 'theme_fifa' ? 'theme-fifa bg-slate-50' :
        'theme-xelo-pro bg-[#F8FAFC]'
    }`}>
            {/* Study Aura - All-Powerful Xelo Effect */}
            <AnimatePresence>
                {isStudying && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(79,70,229,0.1)_0%,_transparent_70%)]" />
                        <motion.div
                            animate={{
                                scale: [1, 1.1, 1],
                                opacity: [0.3, 0.5, 0.3],
                            }}
                            transition={{
                                duration: 4,
                                repeat: Infinity,
                                ease: "easeInOut",
                            }}
                            className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-[conic-gradient(from_0deg,_transparent,_rgba(79,70,229,0.05),_transparent)]"
                        />
                    </motion.div>
                )}
            </AnimatePresence>
      <HistoryPanel 
        isOpen={isHistoryOpen} sessions={sessions} currentSessionId={currentSessionId} onClose={() => setIsHistoryOpen(false)}
        onNewChat={() => { setCurrentSessionId(null); setIsHistoryOpen(false); }}
        onSelectChat={id => { window.speechSynthesis.cancel(); setCurrentSessionId(id); setIsHistoryOpen(false); }}
        onDeleteChat={id => { 
          window.speechSynthesis.cancel(); 
          setSessions(prev => prev.filter(s => s.id !== id));
          if (currentSessionId === id) setCurrentSessionId(null);
        }}
        onRenameChat={(id, t) => setSessions(prev => prev.map(s => s.id === id ? { ...s, title: t } : s))}
        onTogglePin={id => setSessions(prev => prev.map(s => s.id === id ? { ...s, isPinned: !s.isPinned } : s))}
        onLogout={() => { window.speechSynthesis.cancel(); handleLogout(); }} onOpenScores={() => setIsScoresVisible(true)} onOpenFeedback={() => setIsFeedbackVisible(true)} onOpenLab={() => setIsLabOpen(true)}
        onSwitchRole={() => { setUserRole('teacher'); localStorage.setItem('xeloStudyUserRole', 'teacher'); }}
      />
      <main className="flex-1 flex flex-col h-full overflow-hidden relative main-content">
        <header className="h-14 sm:h-20 px-3 sm:px-6 flex items-center justify-between shrink-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-100">
            <div className="flex items-center gap-1.5 sm:gap-4">
                <button onClick={() => setIsHistoryOpen(!isHistoryOpen)} className="p-2 sm:p-3 hover:bg-slate-50 rounded-xl sm:rounded-2xl transition-all text-slate-400 hover:text-indigo-600" title="Toggle Sidebar"><svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
                <button onClick={() => { window.speechSynthesis.cancel(); setCurrentSessionId(null); setIsHistoryOpen(false); }} className="p-2 sm:p-3 hover:bg-slate-50 rounded-xl sm:rounded-2xl transition-all text-slate-400 hover:text-indigo-600" title="New Lesson"><svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 4v16m8-8H4" /></svg></button>
                <div className="flex items-center gap-1.5 sm:gap-3">
                    <Logo className="h-5 w-5 sm:h-8 sm:w-8" skin={studentProfile?.activeSkin} />
                    <h1 className="text-base sm:text-xl font-black italic tracking-tighter uppercase hidden sm:block text-slate-900">Xelo<span className="text-indigo-600">Study</span></h1>
                </div>
            </div>
            
            <div className="flex items-center gap-1.5 sm:gap-3">
                <button 
                    onClick={() => setIsLiveVoiceEnabled(!isLiveVoiceEnabled)} 
                    className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-2xl transition-all flex items-center gap-2 group border-2 ${
                        isLiveVoiceEnabled 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]' 
                        : 'bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100'
                    }`} 
                    title={isLiveVoiceEnabled ? "Xelo Live Assistant Active" : "Enable Xelo Live Assistant"}
                >
                    <div className="relative">
                        <Mic className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isLiveVoiceEnabled ? 'animate-pulse' : ''}`} />
                        {isLiveVoiceEnabled && (
                            <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-emerald-400 rounded-full border-2 border-indigo-600"></span>
                        )}
                    </div>
                    <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] hidden md:block ${isLiveVoiceEnabled ? 'text-white' : 'text-slate-400'}`}>
                        {isLiveVoiceEnabled ? 'Xelo Live' : 'Xelo Live Off'}
                    </span>
                </button>

                {studentProfile?.unlocks?.includes('booster_focus_mode') && (
                    <button 
                        onClick={() => setIsFocusMode(!isFocusMode)} 
                        className={`p-1.5 sm:p-3 rounded-lg sm:rounded-2xl transition-all flex items-center gap-1.5 group ${isFocusMode ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`} 
                        title="Toggle Focus Mode"
                    >
                        <span className="text-sm sm:text-lg">🧘</span>
                        <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-widest hidden md:block ${isFocusMode ? 'text-white' : 'text-slate-400'}`}>Focus Mode</span>
                    </button>
                )}
                
                <button 
                    onClick={() => setIsDailyRewardsOpen(true)} 
                    className="p-1.5 sm:p-3 rounded-lg sm:rounded-2xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all flex items-center gap-1.5 group relative"
                    title="Daily Rewards"
                >
                    <Gift className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                    {(!studentProfile?.lastRewardClaimed || new Date(studentProfile.lastRewardClaimed).toDateString() !== new Date().toDateString()) && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white animate-pulse" />
                    )}
                </button>

                <button 
                    onClick={() => setIsClassroomOpen(true)} 
                    className="p-1.5 sm:p-2.5 px-2.5 sm:px-3.5 rounded-lg sm:rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 hover:bg-emerald-100 transition-all flex items-center gap-1.5 group shadow-xs"
                    title="Google Classroom Hub"
                >
                    <GraduationCap className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-wider hidden lg:block text-emerald-800">Classroom</span>
                </button>

                <button 
                    onClick={() => setIsLabOpen(true)} 
                    className="p-1.5 sm:p-3 rounded-lg sm:rounded-2xl bg-slate-50 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 transition-all flex items-center gap-1.5 group relative"
                    title="Synthesis Lab"
                >
                    <span className="text-sm sm:text-lg">🧪</span>
                </button>

                <button 
                    onClick={() => setIsRightPanelOpen(!isRightPanelOpen)} 
                    className={`p-1.5 sm:p-3 rounded-lg sm:rounded-2xl border-2 transition-all flex items-center gap-1.5 sm:gap-2 group ${
                        isRightPanelOpen 
                        ? 'bg-amber-500 border-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-pulse' 
                        : 'bg-slate-50 border-slate-100 text-slate-400 hover:bg-slate-100'
                    }`}
                    title="Toggle StudyBuddy Toolkit"
                >
                    <span className="text-sm sm:text-lg">🧰</span>
                    <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-wider hidden md:block ${isRightPanelOpen ? 'text-white' : 'text-slate-400'}`}>Toolkit</span>
                </button>




                <div className={`flex bg-indigo-50/50 border border-indigo-100 px-2 sm:px-4 py-1 sm:py-2.5 rounded-full items-center gap-1 sm:gap-4 transition-all xp-pill cursor-default relative ${xpPulsing ? 'scale-110 shadow-lg shadow-indigo-100 border-indigo-300' : ''}`}>
                    <div className="flex flex-col items-start leading-none min-w-[80px]">
                        <div className="flex justify-between w-full mb-1">
                            <span className="text-[5px] sm:text-[7px] font-black text-indigo-400 uppercase tracking-widest">Total Knowledge XP</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2">
                                <Zap className={`w-3 h-3 sm:w-4 sm:h-4 text-indigo-600 fill-current ${xpPulsing ? 'animate-bounce' : ''}`} />
                                <motion.span 
                                    animate={xpPulsing ? { scale: [1, 1.2, 1], color: ['#4f46e5', '#10b981', '#4f46e5'] } : {}}
                                    className="text-[8px] sm:text-xs font-black text-indigo-800 tabular-nums"
                                >
                                    {(studentProfile?.xp || 0).toLocaleString()} XP
                                </motion.span>
                                {isActuallyAdmin && (
                                    <span className="text-[6px] sm:text-[8px] font-black bg-indigo-600 text-white px-1.5 py-0.5 rounded-full uppercase tracking-tighter">Admin</span>
                                )}
                            </div>
                        </div>
                    </div>
                    {surpriseXp && (
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-amber-400 text-white text-[10px] font-black px-2 py-1 rounded-full animate-bounce shadow-lg">
                            ✨ +{surpriseXp} XP!
                        </div>
                    )}
                </div>

                {studentProfile && (
                    <button 
                        onClick={() => setIsGradeSelectorOpen(true)} 
                        className="px-3 sm:px-4 py-1 sm:py-2.5 rounded-full border border-indigo-100 bg-indigo-50/50 hover:bg-indigo-100/70 hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 sm:gap-2 group text-indigo-800 shadow-sm"
                        title="Change Academic Grade Level"
                    >
                        <span className="text-xs sm:text-sm">🎓</span>
                        <div className="flex flex-col items-start text-left leading-none">
                            <span className="text-[5px] sm:text-[7px] font-black text-indigo-400 uppercase tracking-widest mb-1">Academic Grade</span>
                            <span className="text-[8px] sm:text-xs font-black uppercase tracking-wider">{studentProfile.gradeLevel || 'Enter Grade'}</span>
                        </div>
                    </button>
                )}
            </div>
        </header>

        <div className="flex-1 flex flex-row h-full overflow-hidden relative">
          <div className="flex-1 flex flex-col h-full overflow-hidden border-r border-slate-100 relative">
          {/* Pet Dialogue removed from here */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-10 scrollable-container scroll-smooth">
              <div className="max-w-4xl mx-auto space-y-3 sm:space-y-8 pb-32 sm:pb-40">
                  {currentMessages.length === 0 ? (
                      <div className="py-8 sm:py-24 text-center animate-fade-in hero-container">
                          <div className="relative mb-4 sm:mb-10 flex justify-center">
                              <div className="absolute inset-0 bg-indigo-500/5 blur-[100px] rounded-full animate-pulse scale-150"></div>
                              <Logo className="h-16 w-16 sm:h-32 sm:w-32 relative z-10" isAnimating={true} skin={studentProfile?.activeSkin} />
                          </div>
                          <h2 className="text-xl sm:text-4xl font-black tracking-tighter uppercase italic mb-1 sm:mb-4 text-slate-900">Bridge the Gap</h2>
                          <p className="opacity-40 font-bold text-[10px] sm:text-base max-w-[240px] sm:max-w-md mx-auto mb-4 sm:mb-10 text-slate-600 leading-tight sm:leading-relaxed px-4">Find expert private tutors in your city, watch their lessons, and start your learning journey today!</p>
                          <div className="flex justify-center flex-wrap gap-4 mb-8">
                              <button onClick={() => setIsMentorHubVisible(true)} className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-black transition-all shadow-2xl flex items-center gap-2">
                                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg> Find Tutors
                              </button>
                          </div>
                      </div>
                  ) : (
                      <>
                        {currentMessages.map(msg => (
                            <ChatMessage 
                                key={msg.id} 
                                message={msg} 
                                skin={studentProfile?.activeSkin} 
                                onCheckpointAnswer={() => {}} 
                                onPlayVideo={() => {}} 
                                onToggleSpeech={handleToggleSpeech}
                                isSpeaking={false}
                                onUpdateMessage={handleUpdateMessage}
                            />
                        ))}
                        {isLoading && !topicModalContext && (
                            <div className="flex justify-start animate-fade-in">
                                <div className="flex-shrink-0 mr-2 sm:mr-4 mt-1">
                                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center bg-white shadow-lg border border-gray-100">
                                        <Logo className="h-5 w-5 sm:h-7 sm:w-7" isAnimating={true} skin={studentProfile?.activeSkin} />
                                    </div>
                                </div>
                                <div className="bg-white px-4 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl shadow-sm border border-slate-100 flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                    <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                    <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest ml-2">Thinking...</span>
                                </div>
                            </div>
                        )}
                      </>
                  )}
                  {/* Removed duplicate LoadingSpinner */}
                  <div ref={chatEndRef} />
              </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-1.5 sm:p-8 pointer-events-none z-50">
              <div className="max-w-3xl mx-auto pointer-events-auto">
                  {attachments.length > 0 && (
                      <div className="flex gap-2 mb-2 px-4">
                          {attachments.map((att, i) => (
                              <div key={i} className="bg-white/90 backdrop-blur-md border border-slate-200 px-3 py-1.5 rounded-xl flex items-center gap-2 shadow-sm">
                                  <span className="text-[10px] font-bold text-slate-600 truncate max-w-[100px]">{att.name}</span>
                                  <button onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))} className="text-rose-500 hover:text-rose-700">
                                      <X className="w-3 h-3" />
                                  </button>
                              </div>
                          ))}
                      </div>
                  )}
                  <form 
                    onSubmit={e => {
                      e.preventDefault();
                      if (!isLoading && userInput.trim()) {
                        console.log("Form submitted via button/enter, userInput:", userInput);
                        handleSendMessage(userInput);
                      }
                    }}
                    className="p-1 sm:p-3 rounded-xl sm:rounded-[2.5rem] border border-slate-200 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] flex items-center gap-1.5 sm:gap-4 px-2.5 sm:px-8 bg-white/95 backdrop-blur-2xl ring-1 ring-black/5"
                  >
                      <label className="cursor-pointer p-2 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-indigo-600">
                          <Paperclip className="w-5 h-5" />
                          <input type="file" className="hidden" multiple onChange={handleFileUpload} />
                      </label>
                      <button 
                        type="button"
                        onClick={toggleListening}
                        className={`p-2 rounded-full transition-colors ${isListening ? 'bg-rose-100 text-rose-600 animate-pulse' : 'hover:bg-slate-50 text-slate-400 hover:text-indigo-600'}`}
                      >
                          <Mic className="w-5 h-5" />
                      </button>
                      <textarea 
                        value={userInput} 
                        onChange={e => setUserInput(e.target.value)} 
                        onKeyDown={e => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            console.log("Enter key pressed in textarea, userInput:", userInput);
                            e.preventDefault();
                            if (!isLoading && userInput.trim()) {
                              handleSendMessage(userInput);
                            }
                          }
                        }} 
                        placeholder="Ask Xelo..." 
                        className="flex-1 bg-transparent border-none outline-none font-bold text-sm sm:text-lg italic placeholder:opacity-30 min-h-[32px] sm:min-h-[50px] max-h-[100px] resize-none pt-1.5 sm:pt-4 text-slate-900" 
                      />
                      {userInput.trim() && (
                        <button 
                          type="button"
                          onClick={() => setUserInput('')}
                          className="p-2 hover:bg-rose-50 text-slate-300 hover:text-rose-500 rounded-full transition-all"
                          title="Clear Input"
                        >
                          <X className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      )}
                      <button 
                        type="submit"
                        disabled={isLoading || !userInput.trim()} 
                        className="w-8 h-8 sm:w-14 sm:h-14 rounded-full bg-indigo-600 flex items-center justify-center text-white shadow-2xl hover:bg-indigo-700 disabled:opacity-10 transition-all shrink-0"
                      >
                        <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                  </form>
              </div>
          </div>
        </div>

          {/* Right Sidebar: StudyBuddy AI Toolkit Dock */}
          <AnimatePresence>
            {isRightPanelOpen && (
              <>
                {/* Mobile Backdrop */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsRightPanelOpen(false)}
                  className="fixed inset-0 bg-black/50 z-[90] lg:hidden"
                />
                
                {/* Sidebar Container */}
                <motion.div
                  initial={{ x: '100%', opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: '100%', opacity: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                  className="fixed lg:static top-0 right-0 h-full w-[340px] max-w-full bg-white border-l border-slate-100 shadow-2xl lg:shadow-none flex flex-col z-[100] lg:z-10 overflow-hidden main-content shrink-0"
                >
                  <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                    <div>
                      <h3 className="font-black text-xs sm:text-sm uppercase tracking-tight text-slate-900 flex items-center gap-1.5">
                        🧰 StudyBuddy AI Toolkit
                      </h3>
                      <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mt-1">
                        Calibrated: {studentProfile?.gradeLevel || 'Grade 9'}
                      </p>
                    </div>
                    <button 
                      onClick={() => setIsRightPanelOpen(false)}
                      className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-xl transition-all"
                      title="Close Toolkit"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-5 scrollable-container">
                    {[
                      {
                        title: "🧠 Interactive Learning",
                        tools: [
                          {
                            name: "Quiz Challenge",
                            desc: "Interactive multiple-choice test tailored to your topic.",
                            icon: "🧠",
                            action: () => { setTopicModalContext('quiz'); setIsTopicModalVisible(true); setHintsUsedInSession(0); }
                          },
                          {
                            name: "Interactive Task",
                            desc: "Structured, curriculum-aligned exercise worksheets.",
                            icon: "📝",
                            action: () => { setTopicModalContext('worksheet'); setIsTopicModalVisible(true); setHintsUsedInSession(0); }
                          },
                          {
                            name: "Study Flashcards",
                            desc: "Active-recall aids to memorize core terms.",
                            icon: "📇",
                            action: () => { setTopicModalContext('flashcards'); setIsTopicModalVisible(true); setHintsUsedInSession(0); }
                          },
                          {
                            name: "Chapter Explainer",
                            desc: "Deconstruct theories with vivid analogies.",
                            icon: "✨",
                            action: () => { setTopicModalContext('chapter_explainer' as any); setIsTopicModalVisible(true); setHintsUsedInSession(0); }
                          },
                          {
                            name: "Mock Exam Paper",
                            desc: "Custom calibrated final examination simulator.",
                            icon: "🏆",
                            action: () => { setTopicModalContext('exam_paper' as any); setIsTopicModalVisible(true); setHintsUsedInSession(0); }
                          }
                        ]
                      },
                      {
                        title: "⚡ Mindset & Retention",
                        tools: [
                          {
                            name: "Exam Panic Mode",
                            desc: "Overwhelmed? Start calming guided breathing loops.",
                            icon: "🚨",
                            action: () => setIsExamPanicOpen(true)
                          },
                          {
                            name: "Interactive Podcast",
                            desc: "Simulated host chat reviewing this topic.",
                            icon: "🎙️",
                            action: () => setIsPodcastOpen(true)
                          },
                          {
                            name: "Memory Palace Chamber",
                            desc: "Build customized spatial maps to anchor ideas.",
                            icon: "🧠",
                            action: () => setIsMemoryOpen(true)
                          }
                        ]
                      },
                      {
                        title: "📡 Connection & Expert Help",
                        tools: [
                          {
                            name: "Google Classroom Hub",
                            desc: "Sync courses, coursework, and announcements.",
                            icon: "🎓",
                            action: () => setIsClassroomOpen(true)
                          },
                          {
                            name: "Verified Private Tutors",
                            desc: "Browse local expert tutors & watch premium lessons.",
                            icon: "📡",
                            action: () => setIsMentorHubVisible(true)
                          }
                        ]
                      }
                    ].map((group, idx) => (
                      <div key={idx} className="space-y-2">
                        <h4 className="text-[9px] font-black uppercase tracking-widest text-indigo-400 px-1">
                          {group.title}
                        </h4>
                        <div className="space-y-2">
                          {group.tools.map((tool, tIdx) => (
                            <button
                              key={tIdx}
                              onClick={() => {
                                tool.action();
                                if (window.innerWidth < 1024) {
                                  setIsRightPanelOpen(false);
                                }
                              }}
                              className="w-full text-left p-3 bg-slate-50/50 hover:bg-indigo-50/40 border border-slate-100 hover:border-indigo-100/50 rounded-2xl transition-all flex items-start gap-3 group/item hover:scale-[1.02] active:scale-[0.98]"
                            >
                              <span className="text-xl p-2 rounded-xl bg-white border border-slate-100 group-hover/item:border-indigo-100 group-hover/item:scale-110 transition-all shadow-sm shrink-0">
                                {tool.icon}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="font-black text-xs text-slate-800 group-hover/item:text-indigo-600 transition-colors">
                                  {tool.name}
                                </div>
                                <div className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-0.5 leading-snug">
                                  {tool.desc}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>


      </main>

      <LiveVoiceOverlay 
        isEnabled={isLiveVoiceEnabled} 
        historyContext={liveHistoryContext} 
        onCommand={handleLiveCommand} 
        onSendMessage={(text) => handleSendMessage(text)}
        profile={studentProfile} 
      />

      {isLoading && topicModalContext && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-white/80 backdrop-blur-sm">
          <LoadingSpinner message={
            topicModalContext === 'quiz' ? 'Quiz in progress...' :
            topicModalContext === 'worksheet' ? 'Worksheet in progress...' :
            topicModalContext === 'flashcards' ? 'Flashcards in progress...' :
            topicModalContext === 'notes' ? 'Notes in progress...' :
            topicModalContext === 'chapter_explainer' ? 'Explainer in progress...' :
            'Generation in progress...'
          } />
        </div>
      )}

      {isTopicModalVisible && topicModalContext && <TopicSelectionModal profile={studentProfile} type={topicModalContext as any} currentTopic={currentSession?.subject || ''} onClose={() => setIsTopicModalVisible(false)} onSubmit={async (t, grade, examSettings) => {
          setIsTopicModalVisible(false);
          setIsLoading(true);
          
          const timeout = setTimeout(() => {
            addNotification("Crafting your personalized study material...", 'info');
          }, 15000);

          try {
            if (topicModalContext === 'worksheet') { 
              const d = await generateWorksheet(t, { types: ['multiple-choice'], numQuestions: 5, difficulty: 'Medium', gradeLevel: grade }, studentProfile || undefined); 
              if(d) { setWorksheetData(d); setIsWorksheetVisible(true); } 
              else { addNotification("Unable to generate worksheet right now. Please try again.", 'info'); }
            }
            if (topicModalContext === 'quiz') { 
              const d = await generateQuiz(t, { types: ['multiple-choice'], numQuestions: 5, difficulty: 'Medium', gradeLevel: grade }, studentProfile || undefined); 
              if(d) { setQuizData(d); setIsQuizVisible(true); } 
              else { addNotification("Unable to generate quiz right now. Please try again.", 'info'); }
            }
            if (topicModalContext === 'flashcards') { 
              const d = await generateFlashcards(t, grade, studentProfile || undefined); 
              if(d && d.flashcards && d.flashcards.length > 0) { 
                setFlashcardData(d); 
                setIsFlashcardVisible(true); 
              } 
              else { addNotification("Unable to generate flashcards right now. Please try again.", 'info'); }
            }
            if (topicModalContext === 'chapter_explainer' as any) { 
              const d = await generateChapterExplainer(t, { gradeLevel: grade }, studentProfile || undefined); 
              if(d) { setChapterExplainerData(d); setIsChapterExplainerVisible(true); } 
              else { addNotification("Unable to generate explainer right now. Please try again.", 'info'); }
            }
            if (topicModalContext === 'exam_paper' as any) { 
              const d = await generateFullExamPaper(t, grade, studentProfile || undefined, examSettings); 
              if(d) { setExamPaperData(d); setIsExamPaperVisible(true); } 
              else { addNotification("Unable to generate practice exam right now. Please try again.", 'info'); }
            }
            clearTimeout(timeout);
          } catch(e: any) { 
            console.error("Generation error:", e); 
            clearTimeout(timeout);
            addNotification(e?.message || "Generation encountered an issue. Please try again.", 'info');
          } finally { 
            setIsLoading(false); 
          }
      }} />}

      {isWorksheetVisible && worksheetData && <WorksheetModal worksheet={worksheetData} profile={studentProfile} onUseHint={useHintToken} onClose={() => setIsWorksheetVisible(false)} onWorksheetComplete={r => updateStudentXP(r.score * 50, { id: Date.now().toString(), type: 'worksheet', title: r.title, score: r.score, total: r.total, timestamp: Date.now(), xpEarned: r.score * 50 })} />}
      {isQuizVisible && quizData && <QuizModal quiz={quizData} profile={studentProfile} isAdmin={isActuallyAdmin} onUseHint={useHintToken} onClose={() => setIsQuizVisible(false)} onQuizComplete={r => updateStudentXP(r.score * 100, { id: Date.now().toString(), type: 'quiz', title: r.title, score: r.score, total: r.total, timestamp: Date.now(), xpEarned: r.score * 100 })} />}
      {isFlashcardVisible && flashcardData && <FlashcardModal flashcardSet={flashcardData} userEmail={activeEmail} profile={studentProfile} onClose={() => setIsFlashcardVisible(false)} onSessionComplete={() => updateStudentXP(200, { id: Date.now().toString(), type: 'flashcards', title: flashcardData.title, score: 10, total: 10, timestamp: Date.now(), xpEarned: 200 })} />}
      {isChapterExplainerVisible && chapterExplainerData && <ChapterExplainerModal explainer={chapterExplainerData} profile={studentProfile} onClose={() => { setIsChapterExplainerVisible(false); updateStudentXP(150, { id: Date.now().toString(), type: 'chapter_explainer', title: chapterExplainerData.title, score: 1, total: 1, timestamp: Date.now(), xpEarned: 150 }); }} />}
      {isExamPaperVisible && examPaperData && (
        <ExamPaperModal 
          examPaper={examPaperData} 
          profile={studentProfile} 
          onClose={() => setIsExamPaperVisible(false)} 
          onComplete={(score, maxScore) => {
            const earnedXp = Math.round((score / maxScore) * 500);
            updateStudentXP(earnedXp, { 
              id: Date.now().toString(), 
              type: 'quiz', 
              title: examPaperData.title, 
              score: score, 
              total: maxScore, 
              timestamp: Date.now(), 
              xpEarned: earnedXp 
            });
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 5000);
          }} 
        />
      )}
      {isScoresVisible && <ScoresModal scores={scores} studentProfile={studentProfile} onClose={() => setIsScoresVisible(false)} />}
      {isFeedbackVisible && <FeedbackModal userEmail={activeEmail} onClose={() => setIsFeedbackVisible(false)} />}
      
      {isGradeSelectorOpen && studentProfile && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] overflow-y-auto animate-fade-in font-sans">
          <div className="bg-slate-900 border-2 border-indigo-500/30 text-white rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl text-center space-y-6 animate-pop-in">
            <div className="flex justify-between items-start">
              <div className="text-left">
                <h2 className="text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2">🎓 Re-calibrate Grade</h2>
                <p className="text-indigo-200/50 font-bold uppercase tracking-widest text-[9px] mt-1">Calibrate study resources for a different curriculum year</p>
              </div>
              <button onClick={() => setIsGradeSelectorOpen(false)} className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Undergrad'].map((g) => (
                <button
                  key={g}
                  onClick={() => {
                    const updatedProfile = { ...studentProfile, gradeLevel: g };
                    setStudentProfile(updatedProfile);
                    localStorage.setItem(`xeloStudyProfile_${activeEmail}`, JSON.stringify(updatedProfile));
                    addNotification(`Academic Grade recalibrated to ${g}!`, 'info');
                    setIsGradeSelectorOpen(false);
                  }}
                  className={`py-3.5 px-4 rounded-2xl font-black uppercase tracking-wider text-[10px] transition-all border ${
                    studentProfile.gradeLevel === g
                      ? 'bg-indigo-600 text-white border-indigo-400 scale-105'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {isDailyRewardsOpen && studentProfile && (
        <DailyRewardsModal 
            profile={studentProfile} 
            onClaim={handleClaimDailyReward} 
            onClose={() => setIsDailyRewardsOpen(false)} 
        />
      )}

      {isStreakModalVisible && studentProfile && (
        <StreakModal 
          profile={studentProfile} 
          onClose={(xpEarned) => {
            setIsStreakModalVisible(false);
            updateStudentXP(xpEarned, undefined, { 
              streak: (studentProfile.streak || 0) + 1, 
              lastActive: Date.now() 
            });
          }} 
        />
      )}

      {isPodcastOpen && (
        <PodcastModal 
          isOpen={isPodcastOpen}
          profile={studentProfile}
          currentTopic={currentSession?.subject}
          onClose={() => {
            if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
            setIsPodcastOpen(false);
          }} 
        />
      )}

      {isMemoryOpen && (
        <MemoryModal 
          profile={studentProfile}
          onClose={() => {
            if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
            setIsMemoryOpen(false);
          }}
          onUpdateProfile={updateStudentProfile}
        />
      )}

      {isExamPanicOpen && (
        <ExamPanicModal 
          profile={studentProfile}
          isOpen={isExamPanicOpen}
          onClose={() => setIsExamPanicOpen(false)}
          onAddXP={(amount) => updateStudentXP(amount)}
          onTriggerQuiz={async (topic) => {
            setIsExamPanicOpen(false);
            setIsLoading(true);
            try {
              const d = await generateQuiz(topic, { types: ['multiple-choice'], numQuestions: 5, difficulty: 'Medium', gradeLevel: studentProfile?.gradeLevel || 'Grade 9' }, studentProfile || undefined); 
              if(d) { setQuizData(d); setIsQuizVisible(true); } 
              else { addNotification("Unable to generate quiz right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate quiz.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
          onTriggerWorksheet={async (topic) => {
            setIsExamPanicOpen(false);
            setIsLoading(true);
            try {
              const d = await generateWorksheet(topic, { types: ['multiple-choice'], numQuestions: 5, difficulty: 'Medium', gradeLevel: studentProfile?.gradeLevel || 'Grade 9' }, studentProfile || undefined); 
              if(d) { setWorksheetData(d); setIsWorksheetVisible(true); } 
              else { addNotification("Unable to generate worksheet right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate worksheet.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
          onTriggerFlashcards={async (topic) => {
            setIsExamPanicOpen(false);
            setIsLoading(true);
            try {
              const d = await generateFlashcards(topic, studentProfile?.gradeLevel || 'Grade 9', studentProfile || undefined); 
              if(d && d.flashcards && d.flashcards.length > 0) { setFlashcardData(d); setIsFlashcardVisible(true); } 
              else { addNotification("Unable to generate flashcards right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate flashcards.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
          onTriggerExplainer={async (topic) => {
            setIsExamPanicOpen(false);
            setIsLoading(true);
            try {
              const d = await generateChapterExplainer(topic, { gradeLevel: studentProfile?.gradeLevel || 'Grade 9' }, studentProfile || undefined); 
              if(d) { setChapterExplainerData(d); setIsChapterExplainerVisible(true); } 
              else { addNotification("Unable to generate explainer right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate explainer.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
        />
      )}

      {isClassroomOpen && (
        <GoogleClassroomModal
          isOpen={isClassroomOpen}
          onClose={() => setIsClassroomOpen(false)}
          profile={studentProfile}
          onAddXP={(amount) => updateStudentXP(amount)}
          onTriggerQuiz={async (topic) => {
            setIsClassroomOpen(false);
            setIsLoading(true);
            try {
              const d = await generateQuiz(topic, { types: ['multiple-choice'], numQuestions: 5, difficulty: 'Medium', gradeLevel: studentProfile?.gradeLevel || 'Grade 9' }, studentProfile || undefined); 
              if(d) { setQuizData(d); setIsQuizVisible(true); } 
              else { addNotification("Unable to generate quiz right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate quiz.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
          onTriggerWorksheet={async (topic) => {
            setIsClassroomOpen(false);
            setIsLoading(true);
            try {
              const d = await generateWorksheet(topic, { types: ['multiple-choice'], numQuestions: 5, difficulty: 'Medium', gradeLevel: studentProfile?.gradeLevel || 'Grade 9' }, studentProfile || undefined); 
              if(d) { setWorksheetData(d); setIsWorksheetVisible(true); } 
              else { addNotification("Unable to generate worksheet right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate worksheet.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
          onTriggerFlashcards={async (topic) => {
            setIsClassroomOpen(false);
            setIsLoading(true);
            try {
              const d = await generateFlashcards(topic, studentProfile?.gradeLevel || 'Grade 9', studentProfile || undefined); 
              if(d && d.flashcards && d.flashcards.length > 0) { setFlashcardData(d); setIsFlashcardVisible(true); } 
              else { addNotification("Unable to generate flashcards right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate flashcards.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
          onTriggerExplainer={async (topic) => {
            setIsClassroomOpen(false);
            setIsLoading(true);
            try {
              const d = await generateChapterExplainer(topic, { gradeLevel: studentProfile?.gradeLevel || 'Grade 9' }, studentProfile || undefined); 
              if(d) { setChapterExplainerData(d); setIsChapterExplainerVisible(true); } 
              else { addNotification("Unable to generate explainer right now. Please try again.", 'info'); }
            } catch (err) {
              console.error(err);
              addNotification("Failed to generate explainer.", 'info');
            } finally {
              setIsLoading(false);
            }
          }}
        />
      )}

      {showConfetti && (
          <div className="fixed inset-0 z-[999] pointer-events-none flex items-center justify-center">
              <div className="text-6xl animate-bounce">🎉✨🎊</div>
          </div>
      )}

      {isLabOpen && (
        <StudyLabModal 
            profile={studentProfile || ({ name: "Student", email: activeEmail, streak: 1, lastActive: Date.now(), xp: 0, badges: [], unlocks: [], inventory: [], hintCount: 2, streakShields: 0, stats: { gamesWon: 0, scramblesSolved: 0, hangmanWins: 0, matchesCompleted: 0, storiesFinished: 0 }, achievements: [], notifications: [] } as StudentProfile)} 
            onClose={() => setIsLabOpen(false)} 
            onPurchase={item => { 
                console.log("App: Purchase initiated for item:", item.id, item.name);
                const currentP = studentProfile || ({ name: "Student", email: activeEmail, streak: 1, lastActive: Date.now(), xp: 0, badges: [], unlocks: [], inventory: [], hintCount: 2, streakShields: 0, stats: { gamesWon: 0, scramblesSolved: 0, hangmanWins: 0, matchesCompleted: 0, storiesFinished: 0 }, achievements: [], notifications: [] } as StudentProfile);
                
                const hasDiscount = currentP.unlocks?.includes('booster_discount_card');
                const isConsumable = item.type === 'booster';
                const isOwned = !isConsumable && (currentP.unlocks?.includes(item.id) || item.cost === 0 || currentP.activeTheme === item.id || currentP.activeSkin === item.id);
                
                const actualCost = isOwned ? 0 : (hasDiscount ? Math.floor(item.cost * 0.9) : item.cost);

                if ((currentP.xp || 0) >= actualCost) { 
                    console.log("App: Purchase/Equip authorized. Updating profile...");
                    const updates: any = { 
                        xp: Math.max(0, (currentP.xp || 0) - actualCost)
                    };

                    if (!isConsumable) {
                        updates.unlocks = Array.from(new Set([...(currentP.unlocks || []), item.id]));
                    }
                    
                    if (item.type === 'mascot') updates.activeSkin = item.id;
                    if (item.type === 'theme') {
                        updates.activeTheme = item.id;
                        updates.holidayTheme = undefined;
                    }
                    
                    // Specific Item Logic
                    if (item.id.startsWith('hint_pack_')) {
                        const amount = parseInt(item.id.split('_').pop() || '0');
                        updates.hintCount = (currentP.hintCount || 0) + amount;
                    }
                    if (item.id === 'streak_shield') updates.streakShields = (currentP.streakShields || 0) + 1;
                    if (item.id === 'streak_shield_gold') updates.streakShields = (currentP.streakShields || 0) + 3;
                    
                    if (item.id === 'xp_booster_2x') { updates.boosterUntil = Date.now() + 30 * 60 * 1000; updates.boosterMultiplier = 2; }
                    if (item.id === 'xp_booster_3x') { updates.boosterUntil = Date.now() + 60 * 60 * 1000; updates.boosterMultiplier = 3; }
                    if (item.id === 'xp_booster_5x') { updates.boosterUntil = Date.now() + 120 * 60 * 1000; updates.boosterMultiplier = 5; }
                    
                    if (item.id === 'booster_energy_drink') {
                        updates.xp = (updates.xp || 0) + 500;
                    }
                    if (item.id === 'booster_super_fuel') {
                        updates.xp = (updates.xp || 0) + 3000;
                    }

                    updateStudentProfile(updates);
                    if (isOwned && (item.type === 'theme' || item.type === 'mascot')) {
                        addNotification(`Equipped ${item.name}!`, 'info');
                    } else {
                        addNotification(`Successfully unlocked ${item.name}!`, 'info');
                    }
                } else {
                    addNotification("Not enough XP to unlock this item!", 'info');
                }
            }} 
        />
      )}

      {isMentorHubVisible && <VideoLibraryModal isAdmin={isActuallyAdmin} onClose={() => setIsMentorHubVisible(false)} onLike={(videoId) => {
        // We'll let VideoLibraryModal handle its own state or update Firestore here if needed
        // For now, let's just update the local state if it's still used elsewhere, 
        // but VideoLibraryModal fetches from Firestore now.
      }} />}
      
      <style>{`
        .xp-pill { border-radius: 9999px; transition: all 0.5s; cursor: default; }

        /* DARK MATTER THEME */
        .theme-dark-matter { color: #f8fafc; }
        .theme-dark-matter header, .theme-dark-matter .main-content, .theme-dark-matter .bg-white { background-color: #0f172a !important; border-color: #1e293b !important; }
        .theme-dark-matter .text-slate-900 { color: #f8fafc !important; }
        .theme-dark-matter .text-slate-600 { color: #94a3b8 !important; }
        .theme-dark-matter .bg-slate-50 { background-color: #1e293b !important; }
        .theme-dark-matter .bg-white\/90 { background-color: rgba(15, 23, 42, 0.9) !important; }
        .theme-dark-matter .bg-white\/50 { background-color: rgba(15, 23, 42, 0.5) !important; }
        .theme-dark-matter .bg-white\/95 { background-color: rgba(30, 41, 59, 0.95) !important; }
        .theme-dark-matter .border-slate-100, .theme-dark-matter .border-slate-50, .theme-dark-matter .border-slate-200 { border-color: #1e293b !important; }
        .theme-dark-matter .ai-bubble > div { background-color: #1e293b !important; color: #f8fafc !important; border-color: #334155 !important; }
        .theme-dark-matter .prose-container { color: #cbd5e1 !important; }

        /* CYBER NEON THEME */
        .theme-cyber-neon { color: #00ff00; }
        .theme-cyber-neon header, .theme-cyber-neon .main-content, .theme-cyber-neon .bg-white { background-color: #000000 !important; border-color: #00ff00 !important; }
        .theme-cyber-neon .text-slate-900 { color: #00ff00 !important; }
        .theme-cyber-neon .text-slate-600 { color: #00cc00 !important; }
        .theme-cyber-neon .bg-slate-50 { background-color: #050505 !important; }
        .theme-cyber-neon .bg-white\/90 { background-color: rgba(0, 0, 0, 0.9) !important; }
        .theme-cyber-neon .bg-white\/50 { background-color: rgba(0, 0, 0, 0.5) !important; }
        .theme-cyber-neon .bg-white\/95 { background-color: rgba(10, 10, 10, 0.95) !important; }
        .theme-cyber-neon .border-slate-100, .theme-cyber-neon .border-slate-50, .theme-cyber-neon .border-slate-200 { border-color: #00ff00 !important; }
        .theme-cyber-neon .text-indigo-600 { color: #ff00ff !important; }
        .theme-cyber-neon .bg-indigo-600 { background-color: #ff00ff !important; }
        .theme-cyber-neon .bg-indigo-50 { background-color: #1a001a !important; color: #ff00ff !important; }
        .theme-cyber-neon .ai-bubble > div { background-color: #050505 !important; color: #00ff00 !important; border-color: #00ff00 !important; box-shadow: 0 0 10px #00ff0033; }
        .theme-cyber-neon .prose-container { color: #00ff00 !important; }
        .theme-cyber-neon .prose-container h1, .theme-cyber-neon .prose-container h2, .theme-cyber-neon .prose-container h3 { color: #ff00ff !important; }

        /* SUNSET THEME */
        .theme-sunset header, .theme-sunset .main-content, .theme-sunset .bg-white { background-color: #fff7ed !important; border-color: #fed7aa !important; }
        .theme-sunset .text-slate-900 { color: #9a3412 !important; }
        .theme-sunset .bg-indigo-600 { background-color: #f97316 !important; }
        .theme-sunset .text-indigo-600 { color: #ea580c !important; }

        /* OCEAN THEME */
        .theme-ocean header, .theme-ocean .main-content, .theme-ocean .bg-white { background-color: #f0f9ff !important; border-color: #bae6fd !important; }
        .theme-ocean .text-slate-900 { color: #0c4a6e !important; }
        .theme-ocean .bg-indigo-600 { background-color: #0ea5e9 !important; }

        /* FOREST THEME */
        .theme-forest header, .theme-forest .main-content, .theme-forest .bg-white { background-color: #f0fdf4 !important; border-color: #bbf7d0 !important; }
        .theme-forest .text-slate-900 { color: #064e3b !important; }
        .theme-forest .bg-indigo-600 { background-color: #10b981 !important; }

        /* MIDNIGHT THEME */
        .theme-midnight header, .theme-midnight .main-content, .theme-midnight .bg-white { background-color: #020617 !important; border-color: #1e1b4b !important; }
        .theme-midnight .text-slate-900 { color: #e0e7ff !important; }
        .theme-midnight .text-slate-600 { color: #818cf8 !important; }
        .theme-midnight .bg-slate-50 { background-color: #1e1b4b !important; }
        .theme-midnight .ai-bubble > div { background-color: #1e1b4b !important; color: #e0e7ff !important; }

        /* GOLD THEME */
        .theme-gold header, .theme-gold .main-content, .theme-gold .bg-white { background-color: #fffbeb !important; border-color: #fde68a !important; }
        .theme-gold .text-slate-900 { color: #92400e !important; }
        .theme-gold .bg-indigo-600 { background-color: #d97706 !important; }

        /* RETRO THEME */
        .theme-retro header, .theme-retro .main-content, .theme-retro .bg-white { background-color: #fff1f2 !important; border-color: #fecdd3 !important; }
        .theme-retro .text-slate-900 { color: #881337 !important; }
        .theme-retro .bg-indigo-600 { background-color: #e11d48 !important; }

        /* MINIMAL THEME */
        .theme-minimal header, .theme-minimal .main-content, .theme-minimal .bg-white { background-color: #ffffff !important; border-color: #f1f5f9 !important; }
        .theme-minimal .text-slate-900 { color: #000000 !important; }
        .theme-minimal .bg-indigo-600 { background-color: #000000 !important; }

        /* LAVENDER THEME */
        .theme-lavender header, .theme-lavender .main-content, .theme-lavender .bg-white { background-color: #faf5ff !important; border-color: #e9d5ff !important; }
        .theme-lavender .text-slate-900 { color: #581c87 !important; }
        .theme-lavender .bg-indigo-600 { background-color: #9333ea !important; }

        /* MATRIX THEME */
        .theme-matrix { color: #00ff41; font-family: 'Courier New', Courier, monospace !important; }
        .theme-matrix header, .theme-matrix .main-content, .theme-matrix .bg-white { background-color: #000000 !important; border-color: #00ff41 !important; }
        .theme-matrix .text-slate-900 { color: #00ff41 !important; }
        .theme-matrix .bg-indigo-600 { background-color: #003b00 !important; color: #00ff41 !important; border: 1px solid #00ff41; }
        .theme-matrix .ai-bubble > div { background-color: #000000 !important; border: 1px solid #00ff41 !important; color: #00ff41 !important; }

        /* VAPORWAVE THEME */
        .theme-vaporwave header, .theme-vaporwave .main-content, .theme-vaporwave .bg-white { background-color: #fdf4ff !important; border-color: #f5d0fe !important; }
        .theme-vaporwave .text-slate-900 { color: #701a75 !important; }
        .theme-vaporwave .bg-indigo-600 { background-color: #d946ef !important; }
        .theme-vaporwave .text-indigo-600 { color: #c026d3 !important; }

        /* STEAMPUNK THEME */
        .theme-steampunk header, .theme-steampunk .main-content, .theme-steampunk .bg-white { background-color: #f5f5f4 !important; border-color: #d6d3d1 !important; }
        .theme-steampunk .text-slate-900 { color: #44403c !important; }
        .theme-steampunk .bg-indigo-600 { background-color: #78350f !important; }

        /* GLITCH THEME */
        .theme-glitch header, .theme-glitch .main-content, .theme-glitch .bg-white { background-color: #f8fafc !important; border-color: #e2e8f0 !important; }
        .theme-glitch .text-slate-900 { text-shadow: 2px 0 #ff00ff, -2px 0 #00ffff; }
        .theme-glitch .bg-indigo-600 { background-color: #0f172a !important; }

        /* FIFA WORLD CUP THEME (Golden & Royal Blue Light Stadium Edition) */
        .theme-fifa { color: #1e293b; background: radial-gradient(circle at 50% 50%, #fffdf4 0%, #eff6ff 100%) !important; }
        .theme-fifa header, .theme-fifa .main-content, .theme-fifa .bg-white { background-color: #ffffff !important; border-color: #f3f4f6 !important; }
        .theme-fifa .text-slate-900 { color: #1e3a8a !important; font-weight: 800; }
        .theme-fifa .text-slate-600 { color: #475569 !important; }
        .theme-fifa .bg-slate-50 { background-color: #fefcf3 !important; border-color: #fef08a !important; }
        .theme-fifa .bg-white\/90 { background-color: rgba(255, 255, 255, 0.95) !important; }
        .theme-fifa .bg-white\/50 { background-color: rgba(255, 255, 255, 0.6) !important; }
        .theme-fifa .bg-white\/95 { background-color: rgba(255, 255, 255, 0.95) !important; }
        .theme-fifa .border-slate-100, .theme-fifa .border-slate-50, .theme-fifa .border-slate-200 { border-color: #e2e8f0 !important; }
        .theme-fifa .text-indigo-600 { color: #1e40af !important; }
        .theme-fifa .bg-indigo-600 { background: linear-gradient(135deg, #d97706 0%, #2563eb 100%) !important; color: #ffffff !important; font-weight: bold; border: none !important; }
        .theme-fifa .bg-indigo-600:hover { background: linear-gradient(135deg, #b45309 0%, #1d4ed8 100%) !important; opacity: 0.95; }
        .theme-fifa .bg-indigo-50 { background-color: #fffbeb !important; color: #b45309 !important; border: 1px solid #fde68a !important; }
        .theme-fifa .ai-bubble > div { background-color: #fdfaf2 !important; color: #1e3a8a !important; border-color: #fde68a !important; box-shadow: 0 0 15px rgba(217, 119, 6, 0.1); }
        .theme-fifa .user-bubble > div { background-color: #2563eb !important; color: #ffffff !important; }
        .theme-fifa .prose-container { color: #334155 !important; }
        .theme-fifa .prose-container h1, .theme-fifa .prose-container h2, .theme-fifa .prose-container h3 { color: #1e3a8a !important; }
        .theme-fifa input, .theme-fifa textarea, .theme-fifa select { background-color: #ffffff !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
        .theme-fifa .hero-container h2 { background: linear-gradient(to right, #2563eb, #d97706); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }

        /* XELO STUDIO PRO THEME (Specified Palette) */
        .theme-xelo-pro { color: #0F172A; background-color: #F8FAFC !important; }
        .theme-xelo-pro header, .theme-xelo-pro .main-content, .theme-xelo-pro .bg-white { background-color: #FFFFFF !important; border-color: #E2E8F0 !important; }
        .theme-xelo-pro .text-slate-900 { color: #0F172A !important; }
        .theme-xelo-pro .text-slate-600, .theme-xelo-pro .text-slate-500 { color: #64748B !important; }
        .theme-xelo-pro .bg-slate-50 { background-color: #F8FAFC !important; border-color: #E2E8F0 !important; }
        .theme-xelo-pro .border-slate-100, .theme-xelo-pro .border-slate-50, .theme-xelo-pro .border-slate-200 { border-color: #E2E8F0 !important; }
        .theme-xelo-pro .text-indigo-600 { color: #4F46E5 !important; }
        .theme-xelo-pro .bg-indigo-600 { background-color: #4F46E5 !important; color: #FFFFFF !important; }
        .theme-xelo-pro .bg-indigo-600:hover { background-color: #4338CA !important; }
        .theme-xelo-pro .bg-indigo-50 { background-color: #EEF2FF !important; color: #4F46E5 !important; border-color: #C7D2FE !important; }
        .theme-xelo-pro .text-cyan-500, .theme-xelo-pro .text-teal-600 { color: #06B6D4 !important; }
        .theme-xelo-pro .bg-cyan-500 { background-color: #06B6D4 !important; }
        .theme-xelo-pro .text-emerald-500, .theme-xelo-pro .text-emerald-600 { color: #22C55E !important; }
        .theme-xelo-pro .text-amber-500, .theme-xelo-pro .text-amber-600 { color: #F59E0B !important; }
        .theme-xelo-pro .text-red-500, .theme-xelo-pro .text-rose-500 { color: #EF4444 !important; }
        .theme-xelo-pro .ai-bubble > div { background-color: #FFFFFF !important; color: #0F172A !important; border-color: #E2E8F0 !important; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.05); }
        .theme-xelo-pro .user-bubble > div { background-color: #4F46E5 !important; color: #FFFFFF !important; }
      `}</style>
    </div>
    </ErrorBoundary>
  );
}

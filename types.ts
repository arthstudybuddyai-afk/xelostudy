
export interface Video {
  id: string;
  teacherEmail: string;
  teacherName: string;
  teacherLocation: string;
  teacherPhone: string;
  videoUrl?: string;
  fileUrl?: string;
  externalUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  title: string;
  topic: string;
  likes: number;
  views?: number;
  submittedAt: number;
  status: 'pending' | 'approved' | 'rejected';
  contactEmail?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MessageAttachment {
  mimeType: string;
  data: string; // Base64 encoded string
  name: string;
}

export interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: number;
  isError?: boolean;
  retryType?: 'quiz' | 'worksheet' | 'flashcards';
  retryTopic?: string;
  checkpoint?: CheckpointData;
  conceptCard?: ConceptCardData;
  videoSuggestion?: Video;
  groundingSources?: GroundingSource[];
  attachments?: MessageAttachment[];
  isTodo?: boolean;
  isTodoChecked?: boolean;
}

export interface ConceptCardData {
  title: string;
  summary: string;
  imageUrl?: string;
}

export interface CheckpointData {
  question: string;
  options: string[];
  answer: string;
  isComplete?: boolean;
  userAnswer?: string;
}

export interface ChatSession {
  id:string;
  title: string;
  timestamp: number;
  messages: Message[];
  subject?: string;
  isNew?: boolean;
  role?: 'student' | 'teacher';
  isPinned?: boolean;
  summary?: string; 
}

export interface QuizQuestion {
  question: string;
  type: 'multiple-choice' | 'short-answer';
  options?: string[];
  answer: string;
  explanation: string;
  hint?: string;
}

export interface Quiz {
  title: string;
  questions: QuizQuestion[];
}

export interface WorksheetQuestion {
  question: string;
  answer: string;
  options?: string[];
  hint?: string;
}

export interface WorksheetSection {
  title: string;
  type: 'vocabulary' | 'fill-in-the-blank' | 'short-answer' | 'true-false' | 'multiple-choice';
  questions: WorksheetQuestion[];
}

export interface Worksheet {
  title: string;
  sections: WorksheetSection[];
}

export interface Flashcard {
  front: string;
  back: string;
  mastery?: 'low' | 'medium' | 'high';
}

export interface FlashcardSet {
  title: string;
  flashcards: Flashcard[];
}

export interface ScoreRecord {
  id: string;
  type: 'quiz' | 'worksheet' | 'flashcards' | 'notes' | 'chapter_explainer' | 'mini_game';
  title: string;
  score: number;
  total: number;
  timestamp: number;
  xpEarned?: number;
}

export interface ChapterExplainer {
  title: string;
  coreIdea: string;
  sections: {
    title: string;
    content: string;
  }[];
  examEssentials: string;
  examQuestions: {
    question: string;
    answer: string;
  }[];
  strategyTips: string;
  finalRecap: string;
}

export interface ExamQuestion {
  id: string;
  question: string;
  type: 'mcq' | 'short' | 'long';
  options?: string[]; // for mcq
  correctAnswer: string; // for mcq or short/long suggested answer key
}

export interface ExamPaper {
  title: string;
  subject: string;
  gradeLevel: string;
  timeLimitMinutes: number;
  maxMarks: number;
  instructions: string[];
  questions: ExamQuestion[];
}

export interface TeacherProfile {
  uid?: string;
  name: string;
  location: string;
  email: string;
  phone: string;
  likes: number;
  authProvider?: 'google' | 'guest' | 'email';
}

export interface StudentStats {
    gamesWon: number;
    scramblesSolved: number;
    hangmanWins: number;
    matchesCompleted: number;
    storiesFinished: number;
}

export interface DailyQuest {
    id: string;
    title: string;
    goal: number;
    current: number;
    reward: number;
    type: 'quiz' | 'study_time' | 'flashcards' | 'worksheet';
}

export interface StudentProfile {
    uid?: string;
    name: string;
    nameLower?: string;
    email: string;
    gradeLevel?: string;
    streak: number;
    lastActive: number;
    xp: number; // Spendable XP
    badges: string[];
    unlocks: string[]; // IDs of purchased permanent modules
    inventory: string[]; // Consumables owned
    activeTheme?: string;
    activeSkin?: string; // Current Mascot Skin
    hintCount: number; // Available hint tokens
    streakShields: number; // Protects streak from breaking
    boosterUntil?: number; // Timestamp for XP booster
    boosterMultiplier?: number; // 2, 3, or 5
    stats: StudentStats;
    achievements: Achievement[];
    notifications: { id: string; message: string; timestamp: number; read: boolean }[];
    authProvider?: 'google' | 'guest' | 'email';
    workshopItems?: string[];
    dailyQuests?: DailyQuest[];
    lastDailyQuestRefresh?: number;
    lastFestivalApplied?: string;
    lastRewardClaimed?: number;
    rewardHistory?: string[];
    holidayTheme?: string;
    lastThemeReset?: string;
    memories?: string[];
}

export interface TeacherNotification {
  id: string;
  message: string;
  timestamp: number;
  read: boolean;
  targetEmail?: string;
}

export interface Feedback {
  id: string;
  rating: number;
  comment: string;
  timestamp: number;
  userEmail?: string | null;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  unlockedAt?: number;
}

export interface Challenge {
  id: string;
  title: string;
  goal: number;
  current: number;
  reward: number;
  deadline: number;
}

export interface PodcastTurn {
  speaker: string;
  voice: string;
  text: string;
}

export interface PodcastChapter {
  id: string;
  title: string;
  description: string;
  turns: PodcastTurn[];
  isGenerated: boolean;
}

export interface PodcastScript {
  title: string;
  description: string;
  turns: PodcastTurn[];
  version?: 'overview' | 'deep' | 'qa_prep' | 'news_bulletin';
  lengthMode?: 'short' | 'medium' | 'long' | 'full_show';
  chapters?: PodcastChapter[];
}

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

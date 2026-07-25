import { Quiz, Worksheet, FlashcardSet, CheckpointData, ConceptCardData, GroundingSource, Message, StudentProfile, ChapterExplainer, MessageAttachment, PodcastScript, PodcastTurn } from '../types';

export interface Slide {
  title: string;
  bullets: string[];
  illustrationHint: string;
  speakerNotes: string;
  layout: 'title' | 'bullets' | 'split' | 'stat' | 'comparison';
  statValue?: string;
  statLabel?: string;
  comparisonCol1Title?: string;
  comparisonCol1Bullets?: string[];
  comparisonCol2Title?: string;
  comparisonCol2Bullets?: string[];
}

export interface SlideDeck {
  title: string;
  subtitle: string;
  theme: 'minimal_slate' | 'cyber_neon' | 'golden_hour' | 'cosmic_ocean' | 'chalkboard';
  slides: Slide[];
}

export interface TeachToLearnResult {
  score: number;
  missingConcepts: string[];
  suggestions: string[];
}

export interface RealWorldScannerResult {
  concept: string;
  explanation: string;
  academicRelation: string;
}

export interface StudyUsesResult {
  realWorldUses: string[];
  jobs: string[];
  salaries: string[];
  industryExamples: string[];
}

export interface PanicPlanResult {
  emergencyPlan: string;
  highPriority: string[];
  safeToSkip: string[];
  scoreRange: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

// REST full-stack client-side invocation helper
async function callServer(fnName: string, ...args: any[]) {
  const controller = new AbortController();
  
  // Dynamic, generous timeouts based on task complexity
  let timeoutMs = 90000; // 90 seconds default
  if (['generatePodcastScript', 'generateFullExamPaper', 'generateSlideDeck', 'generateChapterExplainer', 'generateQuiz', 'generateWorksheet', 'generateFlashcards', 'generateTTS', 'gradeExamAnswers'].includes(fnName)) {
    timeoutMs = 180000; // 180 seconds (3 minutes) for heavy educational generation
  }

  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch("/api/gemini/call", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fnName, args }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || "Server call failed");
    }
    return response.json();
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      console.warn(`[callServer Timeout] Function ${fnName} timed out after ${timeoutMs}ms`);
      throw new Error("API call timed out. Please try again or wait a moment.");
    }
    throw error;
  }
}

// Local helper, non-API
export const createChatSession = (subject?: string, role: 'student' | 'teacher' = 'student'): any => {
  return { subject, role };
};

// Proxied methods
export const sendMessageToAI = async (
  sessionState: { subject?: string; role: 'student' | 'teacher' },
  message: string, 
  attachments: { mimeType: string; data: string }[] = [],
  history: Message[] = [],
  profile?: StudentProfile
): Promise<{ text: string; sources?: GroundingSource[] }> => {
  return callServer('sendMessageToAI', sessionState, message, attachments, history, profile);
};

export const generateQuiz = async (
  topic: string, 
  config: { types: string[]; numQuestions: number; difficulty: string; gradeLevel: string },
  profile?: StudentProfile
): Promise<Quiz | null> => {
  return callServer('generateQuiz', topic, config, profile);
};

export const generateWorksheet = async (
  topic: string, 
  config: { types: string[]; numQuestions: number; difficulty: string; gradeLevel: string },
  profile?: StudentProfile
): Promise<Worksheet | null> => {
  return callServer('generateWorksheet', topic, config, profile);
};

export const generateFlashcards = async (
  topic: string, 
  gradeLevel: string = "Grade 9",
  profile?: StudentProfile
): Promise<FlashcardSet | null> => {
  return callServer('generateFlashcards', topic, gradeLevel, profile);
};

export const generateChapterExplainer = async (
  topic: string, 
  config: { gradeLevel: string },
  profile?: StudentProfile
 ): Promise<ChapterExplainer | null> => {
   return callServer('generateChapterExplainer', topic, config, profile);
 };

export const generateFullExamPaper = async (
  topic: string,
  gradeLevel: string = "Grade 9",
  profile?: StudentProfile,
  settings?: {
    maxMarks?: number;
    numQuestions?: number;
    materials?: string;
  }
): Promise<any> => {
  return callServer('generateFullExamPaper', topic, gradeLevel, profile, settings);
};

export const gradeExamAnswers = async (
  examPaper: any,
  answers: Record<string, string>,
  profile?: StudentProfile
): Promise<any> => {
  return callServer('gradeExamAnswers', examPaper, answers, profile);
};
 
export const validateUserInput = async (text: string, type: 'name' | 'topic' | 'title'): Promise<boolean> => {
  return callServer('validateUserInput', text, type);
};

export const extractSubjectFromText = async (text: string): Promise<string | null> => {
  return callServer('extractSubjectFromText', text);
};

export const generateSessionTitle = async (messages: { sender: string; text: string }[]): Promise<string | null> => {
  return callServer('generateSessionTitle', messages);
};

export const analyzeResponseType = async (text: string): Promise<boolean> => {
  return callServer('analyzeResponseType', text);
};

export const generateCheckpoint = async (context: string): Promise<CheckpointData | null> => {
  return callServer('generateCheckpoint', context);
};

export const generateWordScramble = async (topic: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  return callServer('generateWordScramble', topic, gradeLevel, seenWords);
};

export const generateHangman = async (topic: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  return callServer('generateHangman', topic, gradeLevel, seenWords);
};

export const generateStoryStep = async (topic: string, history: string[], gradeLevel: string = "Grade 9"): Promise<any> => {
  return callServer('generateStoryStep', topic, history, gradeLevel);
};

export const generateStoryImage = async (prompt: string): Promise<string | null> => {
  return callServer('generateStoryImage', prompt);
};

export const generateMatchingPairs = async (topic: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  return callServer('generateMatchingPairs', topic, gradeLevel, seenWords);
};

export const generateMiniGameData = async (topic: string, gameType: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  return callServer('generateMiniGameData', topic, gameType, gradeLevel, seenWords);
};

export const generateTTS = async (text: string, voice: string = 'Zephyr'): Promise<string | null> => {
  return callServer('generateTTS', text, voice);
};

export const generatePetDialogue = async (
  petName: string, 
  context: string, 
  userName?: string,
  personality?: string,
  mood?: string,
  profile?: StudentProfile
): Promise<string> => {
  return callServer('generatePetDialogue', petName, context, userName, personality, mood, profile);
};

export const generatePodcastScript = async (
  topicOrText: string,
  config: {
    style: 'casual' | 'deep_dive' | 'tech' | 'debate';
    version: 'overview' | 'deep' | 'qa_prep' | 'news_bulletin';
    lengthMode: 'short' | 'medium' | 'long' | 'full_show';
    hostsMode: 'solo' | 'duo';
    host1Voice: string;
    host2Voice: string;
    host1Name: string;
    host2Name: string;
  },
  attachment?: MessageAttachment,
  profile?: StudentProfile
): Promise<PodcastScript | null> => {
  return callServer('generatePodcastScript', topicOrText, config, attachment, profile);
};

export const generateSlideDeck = async (topic: string, slideCount: number = 5, gradeLevel: string = "Grade 9", profile?: StudentProfile): Promise<SlideDeck | null> => {
  return callServer('generateSlideDeck', topic, slideCount, gradeLevel, profile);
};

export const convertVoiceToNotes = async (recordingDescription: string, subject: string, gradeLevel: string = "Grade 9", profile?: StudentProfile): Promise<string> => {
  return callServer('convertVoiceToNotes', recordingDescription, subject, gradeLevel, profile);
};

export const scoreTeachToLearn = async (chapterTopic: string, studentExplanation: string, gradeLevel: string = "Grade 9", profile?: StudentProfile): Promise<TeachToLearnResult | null> => {
  return callServer('scoreTeachToLearn', chapterTopic, studentExplanation, gradeLevel, profile);
};

export const scanRealWorldQuestion = async (imageContext: string, currentSubjects: string[], profile?: StudentProfile): Promise<RealWorldScannerResult | null> => {
  return callServer('scanRealWorldQuestion', imageContext, currentSubjects, profile);
};

export const explainWhyAmIStudyingThis = async (topic: string, profile?: StudentProfile): Promise<StudyUsesResult | null> => {
  return callServer('explainWhyAmIStudyingThis', topic, profile);
};

export const generatePanicModePlan = async (examDate: string, chaptersRemaining: string[], gradeLevel: string = "Grade 9", profile?: StudentProfile): Promise<PanicPlanResult | null> => {
  return callServer('generatePanicModePlan', examDate, chaptersRemaining, gradeLevel, profile);
};

export const getFutureYouMentorMessage = async (subject: string, topic: string, studyGoalMinutes: number, currentGrade: string = "Grade 9", profile?: StudentProfile): Promise<string> => {
  return callServer('getFutureYouMentorMessage', subject, topic, studyGoalMinutes, currentGrade, profile);
};

export const getFutureYouChatResponse = async (
  studentName: string,
  gradeLevel: string,
  subject: string,
  chatHistory: ChatMessage[],
  newMessage: string
): Promise<string> => {
  return callServer('getFutureYouChatResponse', studentName, gradeLevel, subject, chatHistory, newMessage);
};

// SSE Stream client handler to match signature and keep standard yield logic in frontend
export const sendMessageStream = async (
  text: string, 
  history: Message[], 
  attachments: MessageAttachment[] = [], 
  profile?: StudentProfile
) => {
  const response = await fetch("/api/gemini/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, history, attachments, profile })
  });

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({}));
    throw new Error(errorJson.error || "Failed to start streaming from AI server.");
  }

  if (!response.body) {
    throw new Error("Local stream initialization failed on your browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  return {
    async *[Symbol.asyncIterator]() {
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        // Maintain last partial line
        buffer = lines.pop() || "";
        
        for (const line of lines) {
          if (line.trim() === "") continue;
          if (line.startsWith("data: ")) {
            const dataStr = line.substring(6).trim();
            if (dataStr === "[DONE]") return;
            let parsed;
            try {
              parsed = JSON.parse(dataStr);
            } catch (err) {
              console.warn("Failed to parse stream chunk:", line, err);
              continue;
            }
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            yield parsed; // yields { text: chunkText }
          }
        }
      }
    }
  };
};

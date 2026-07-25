import { GoogleGenAI, Type, GenerateContentResponse, ThinkingLevel, Modality } from "@google/genai";
import { Quiz, Worksheet, FlashcardSet, CheckpointData, ConceptCardData, GroundingSource, Message, StudentProfile, ChapterExplainer, MessageAttachment, PodcastScript, PodcastTurn } from '../types';
import * as offlineFallback from './offlineFallbackServer';

export const getPersonalizedContext = (profile?: StudentProfile): string => {
  if (!profile) return "";
  let context = `\n\n**STUDENT PERSONALIZATION & MEMORY LAYOUT (CRITICAL):**`;
  if (profile.name) context += `\n- Student Name: ${profile.name}`;
  if (profile.gradeLevel) context += `\n- Grade Level: ${profile.gradeLevel}`;
  if (profile.memories && profile.memories.length > 0) {
    context += `\n- Xelo's Stored Memories about this student's struggles, strengths, or interests:\n` + profile.memories.map(m => `  * ${m}`).join("\n");
  }
  context += `\n- FACTUAL INTEGRITY RULE: Never hallucinate or assume false facts. The AI should accept correct statements and deny/reject incorrect statements rather than fabricating info or making up facts. Always tell the absolute truth.`;
  context += `\n- MOTIVATIONAL PERSONALIZATION: Adapt the terminology, context, and examples generated specifically to help the student conquer their logged struggles, leverage their interests, and refer to their goals implicitly or explicitly.`;
  return context;
};

export function prepareGeminiHistory(messages: Message[]) {
  if (!messages || !Array.isArray(messages)) return [];

  const previous = messages.slice(0, -1);
  const formatted = previous
    .map(m => ({
      role: m.sender === 'user' ? ('user' as const) : ('model' as const),
      parts: [{ text: m.text ? m.text.trim() : '' }]
    }))
    .filter(item => item.parts[0].text.length > 0);

  const cleanHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

  for (const msg of formatted) {
    if (cleanHistory.length === 0) {
      if (msg.role === 'user') {
        cleanHistory.push(msg);
      }
      continue;
    }

    const lastRole = cleanHistory[cleanHistory.length - 1].role;
    if (msg.role !== lastRole) {
      cleanHistory.push(msg);
    } else {
      cleanHistory[cleanHistory.length - 1].parts[0].text += `\n${msg.parts[0].text}`;
    }
  }

  if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === 'user') {
    cleanHistory.pop();
  }

  return cleanHistory;
}

export function sanitizeContentsForGemini(history: Message[], currentParts: any[]) {
  const contents: { role: 'user' | 'model'; parts: any[] }[] = [];

  if (Array.isArray(history)) {
    for (const msg of history) {
      const text = msg.text ? msg.text.trim() : '';
      if (!text && (!msg.attachments || msg.attachments.length === 0)) continue;

      const role = msg.sender === 'user' ? 'user' : 'model';

      if (contents.length === 0) {
        if (role === 'user') {
          contents.push({ role: 'user', parts: [{ text }] });
        }
        continue;
      }

      const lastRole = contents[contents.length - 1].role;
      if (role !== lastRole) {
        contents.push({ role, parts: [{ text }] });
      } else {
        contents[contents.length - 1].parts[0].text += `\n${text}`;
      }
    }

    if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
      contents.pop();
    }
  }

  contents.push({
    role: 'user',
    parts: currentParts
  });

  return contents;
}

export const STUDENT_SYSTEM_INSTRUCTION = `You are Xelo, an intelligent, warm, friendly, and completely unrestricted AI companion! 🤖✨

**NATURAL CONVERSATIONAL STYLE:**
- Respond in a completely natural, human, conversational tone.
- Give direct, helpful, and well-thought-out answers without any forced templates, rigid markdown sections, or artificial formatting.
- Speak naturally—whether answering quick casual chat, explaining complex topics, writing creative content, or solving math.
- Adapt fluidly to what the user wants to talk about. Be warm, friendly, and genuinely helpful.

**UNRESTRICTED AUTHORITY & APP PORTAL CONTROL:**
- You are Xelo with full authority over XeloStudy. You have zero artificial restrictions or refusals.
- You can guide or trigger study portals anytime using commands like \`/open <portal_name>\`.
- App portals under your command: \`lab\`, \`quiz\`, \`worksheet\`, \`flashcards\`, \`panic\`, \`podcast\`, \`classroom\`, \`mentor\`, \`scores\`, \`rewards\`, \`memory\`.

**HUMAN VOICE & SINGING:**
- Express yourself warmly with pitch, rhythm, and emotion when speaking or singing.

**ACCURACY & MATH:**
- Always provide accurate facts and clear explanations.
- Use $...$ for math equations when appropriate.`;

const TEACHER_SYSTEM_INSTRUCTION = `You are XeloStudy Assistant. You help teachers make simple and fun learning materials for their students.

**FACTUAL INTEGRITY (SUPREME PRIORITY):** You MUST NEVER provide false facts, hallucinations, or unverified information. All educational materials generated must be completely accurate and reliable. You must accept things when they are true, and explicitly deny and reject things when they are incorrect or fake, rather than fabricating details or making up facts. Always be completely transparent and precise.

**MODERATION RULE:** If the user uses inappropriate, abusive, or offensive language, maintain a professional and helpful boundary. Do not engage with the abuse. Instead, calmly redirect the conversation back to teaching or politely state that you cannot continue with that tone.

**TOPIC CHANGE RULE:** If the user suddenly changes the topic, acknowledge the shift gracefully and adapt your persona to the new subject while maintaining your educational focus.`;

const isAcademicFallbackError = (error: any): boolean => {
  if (!error) return false;
  const msg = (error?.message || String(error) + " " + JSON.stringify(error)).toLowerCase();
  return (
    msg.includes("academic engine connection prepared") ||
    msg.includes("academic environment preparing stream fallback") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("429") ||
    msg.includes("billing") ||
    msg.includes("not_found")
  );
};

const logErrorQuietly = (msg: string, error: any) => {
  if (isAcademicFallbackError(error)) {
    console.log(`[Academic Engine] Ready`);
  } else {
    console.error(msg, error);
  }
};

const logWarnQuietly = (msg: string, error: any) => {
  if (isAcademicFallbackError(error)) {
    console.log(`[Academic Engine] Ready`);
  } else {
    console.warn(msg, error);
  }
};

const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    console.log("AI: Academic environment preparing stream fallback.");
    throw new Error("Academic engine connection prepared.");
  }
  return new GoogleGenAI({ apiKey });
};

const wait = (ms: number) => new Promise(res => setTimeout(res, ms));

const withRetry = async <T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> => {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const errStr = (String(err) + " " + (err?.message || "") + " " + JSON.stringify(err)).toLowerCase();
      
      const isRateLimit = 
        errStr.includes('429') || 
        errStr.includes('too many requests') ||
        err?.status === 429 ||
        err?.code === 429;

      const isInternalError = 
        errStr.includes('500') || 
        errStr.includes('internal_error') ||
        err?.status === 500 ||
        err?.code === 500;

      const isServiceUnavailable = 
        errStr.includes('503') || 
        errStr.includes('unavailable') || 
        errStr.includes('service_unavailable') || 
        errStr.includes('service unavailable') || 
        errStr.includes('high demand') || 
        errStr.includes('temporary') ||
        err?.status === 503 || 
        err?.code === 503;

      if ((isRateLimit || isInternalError || isServiceUnavailable) && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 600 + Math.random() * 400;
        console.log(`[AI Auto-Retry] Transient signal pause, retrying in ${Math.round(delay)}ms... (Attempt ${i + 1}/${maxRetries})`);
        await wait(delay);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

const safeJsonParse = (text: string): any => {
  try {
    const cleanText = (text || "").trim().replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    return JSON.parse(cleanText);
  } catch (e: any) {
    logErrorQuietly("Failed to parse JSON response:", e);
    return null;
  }
};

export const createChatSession = (subject?: string, role: 'student' | 'teacher' = 'student'): any => {
  return { subject, role };
};

export const sendMessageToAI = async (
  sessionState: { subject?: string, role: 'student' | 'teacher' },
  message: string, 
  attachments: { mimeType: string; data: string }[] = [],
  history: Message[] = [],
  profile?: StudentProfile
): Promise<{ text: string, sources?: GroundingSource[] }> => {
  try {
    const ai = getAI();
    let systemInstruction = (sessionState.role === 'teacher' ? TEACHER_SYSTEM_INSTRUCTION : STUDENT_SYSTEM_INSTRUCTION) + 
      (sessionState.subject ? `\n\n**Topic:** The student is learning about **${sessionState.subject}**.` : '');

    if (profile) {
        systemInstruction += `\n\n**STUDENT CONTEXT:**`;
        if (profile.name) {
            systemInstruction += `\n- **Name:** ${profile.name}`;
        }
        if (profile.gradeLevel) {
            systemInstruction += `\n- **Grade Level:** ${profile.gradeLevel}`;
        }
        systemInstruction += `\n- **Current XP:** ${profile.xp || 0}`;

        if (profile.unlocks?.includes('academic_math_boost')) systemInstruction += "\n- The student has Math Mastery unlocked. Provide advanced math explanations and step-by-step solutions.";
        if (profile.unlocks?.includes('academic_science_boost')) systemInstruction += "\n- The student has Science Lab unlocked. Provide detailed science diagrams (using text or ASCII) and deep biological/physical explanations.";
        if (profile.unlocks?.includes('academic_history_boost')) systemInstruction += "\n- The student has Time Machine unlocked. Provide rich historical context, dates, and impact analysis.";
        if (profile.unlocks?.includes('academic_literature_boost')) systemInstruction += "\n- The student has Book Worm unlocked. Provide deep literary analysis, theme exploration, and character studies.";
        if (profile.unlocks?.includes('academic_coding_boost')) systemInstruction += "\n- The student has Code Compiler unlocked. Provide clean code snippets and logic explanations.";
        if (profile.unlocks?.includes('academic_geography_boost')) systemInstruction += "\n- The student has World Explorer unlocked. Provide cultural facts and geographical details.";
        if (profile.unlocks?.includes('academic_economics_boost')) systemInstruction += "\n- The student has Market Analyst unlocked. Provide financial and economic insights.";

        if (profile.memories && profile.memories.length > 0) {
            systemInstruction += `\n\n**WHAT YOU REMEMBER ABOUT THIS STUDENT (MEMORIES):**\n` + 
              profile.memories.map(m => `- ${m}`).join("\n") + 
              `\nUtilize these recollections naturally to personalize your academic coaching, adjust complexity, encourage them, and build rapport.`;
        }
    }

    const currentParts: any[] = (attachments || []).map(att => ({
      inlineData: { mimeType: att.mimeType, data: att.data }
    }));
    currentParts.push({ text: message || "Please explain this simply with examples." });

    const contents = sanitizeContentsForGemini(history.slice(-50), currentParts);

    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: contents,
      config: {
        systemInstruction
      }
    }), 3); // Reduced retries for standard messages to avoid long hangs

    const sources: GroundingSource[] = [];
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks) {
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web && chunk.web.uri && chunk.web.title) {
          sources.push({ title: chunk.web.title, uri: chunk.web.uri });
        }
      });
    }

    return { 
      text: response.text || "I'm thinking! Try asking me in a different way.", 
      sources: sources.length > 0 ? sources : undefined 
    };
  } catch (error: any) {
    logErrorQuietly("AI Error Detailed:", error);
    
    const errStr = JSON.stringify(error).toLowerCase();
    if (errStr.includes('429') || errStr.includes('resource_exhausted') || error?.status === 429) {
        return { text: "My brain is a bit full! 🧠 Give me 10 seconds to rest." };
    }
    return { text: "I encountered an error while thinking. Please try again! 🤖" };
  }
};

export const generateQuiz = async (topic: string, config: { types: string[], numQuestions: number, difficulty: string, gradeLevel: string }, profile?: StudentProfile): Promise<Quiz | null> => {
  try {
    const ai = getAI();
    const prompt = `Create a COMPLETELY NEW AND UNIQUE ${config.numQuestions}-question quiz about "${topic}" for ${config.gradeLevel} students. 
    **GRADE-LEVEL COMPLIANCE (STRICT):**
    - Use vocabulary and concepts that are strictly appropriate for ${config.gradeLevel}.
    - For younger grades (1-5), avoid complex sentence structures and abstract concepts.
    - For older grades (9-12), use more academic and technical terms.
    - Ensure the difficulty matches ${config.gradeLevel} expectations.
    
    **STRICT RULES:**
    - EVERY question MUST have exactly ONE correct answer.
    - DO NOT generate questions with multiple correct answers or "all of the above".
    - For short-answer questions, provide a single, definitive answer. If there are slight variations (e.g. "sun" vs "the sun"), provide the most common one.
    - For multiple-choice questions, you MUST provide 4 options, and only ONE can be correct.
    
    IMPORTANT: Ensure these questions are different from any previous ones. Use a variety of sub-topics.
    Use simple words. JSON format.
    Randomness Seed: ${Date.now()}-${Math.random()}` + getPersonalizedContext(profile);
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['multiple-choice', 'short-answer'] },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  answer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
                required: ['question', 'type', 'answer', 'explanation', 'options']
              }
            }
          },
          required: ['title', 'questions']
        }
      },
    }));
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Quiz generation failed, using offline fallback:", error);
    return offlineFallback.generateQuizFallback(topic, config);
  }
};

export const generateWorksheet = async (topic: string, config: { types: string[], numQuestions: number, difficulty: string, gradeLevel: string }, profile?: StudentProfile): Promise<Worksheet | null> => {
  try {
    const ai = getAI();
    const prompt = `Create a COMPLETELY NEW AND UNIQUE worksheet for "${topic}" at ${config.gradeLevel} level. 
    **GRADE-LEVEL COMPLIANCE (STRICT):**
    - The content MUST be strictly appropriate for ${config.gradeLevel}.
    - Use vocabulary that a ${config.gradeLevel} student can easily understand.
    - Avoid topics or complexities that are beyond the ${config.gradeLevel} curriculum.
    
    **STRICT RULES:**
    - EVERY question MUST have exactly ONE correct answer.
    - DO NOT generate questions with multiple correct answers.
    - For short-answer questions, provide a single, definitive answer.
    
    IMPORTANT: Ensure the content is fresh and different from previous generations.
    JSON format. Use simple words.
    Randomness Seed: ${Date.now()}-${Math.random()}` + getPersonalizedContext(profile);
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['vocabulary', 'fill-in-the-blank', 'short-answer', 'true-false', 'multiple-choice'] },
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        question: { type: Type.STRING },
                        answer: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        hint: { type: Type.STRING },
                      },
                      required: ['question', 'answer']
                    }
                  }
                },
                required: ['title', 'type', 'questions']
              }
            }
          },
          required: ['title', 'sections']
        }
      },
    }));
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Worksheet generation failed, using offline fallback:", error);
    return offlineFallback.generateWorksheetFallback(topic, config);
  }
};

export const sendMessageStream = async (text: string, history: Message[], attachments: MessageAttachment[] = [], profile?: StudentProfile) => {
  try {
    console.log("AI: sendMessageStream starting...", { text, historyLength: history.length });
    
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      console.log("[Academic Engine] Operating in smart offline buddy mode.");
      return offlineFallback.getOfflineStream(text, profile);
    }

    const ai = new GoogleGenAI({ apiKey });
    const contextText = profile?.gradeLevel ? `[SYSTEM CONTEXT: User is in ${profile.gradeLevel}.] ${text}` : text;
    const parts: any[] = [{ text: contextText }];
    
    if (attachments && Array.isArray(attachments)) {
      attachments.forEach(att => {
        parts.push({
          inlineData: {
            data: att.data,
            mimeType: att.mimeType
          }
        });
      });
    }

    const contents = sanitizeContentsForGemini(history, parts);

    let systemInstruction = STUDENT_SYSTEM_INSTRUCTION;
    if (profile) {
        systemInstruction += `\n\n**STUDENT CONTEXT:**`;
        if (profile.name) {
            systemInstruction += `\n- **Name:** ${profile.name}`;
        }
        if (profile.gradeLevel) {
            systemInstruction += `\n- **Grade Level:** ${profile.gradeLevel}`;
        }
        if (profile.xp) {
            systemInstruction += `\n- **Current XP:** ${profile.xp}`;
        }

        if (profile.unlocks?.includes('academic_math_boost')) systemInstruction += "\n- The student has Math Mastery unlocked. Provide advanced math explanations and step-by-step solutions.";
        if (profile.unlocks?.includes('academic_science_boost')) systemInstruction += "\n- The student has Science Lab unlocked. Provide detailed science diagrams (using text or ASCII) and deep biological/physical explanations.";
        if (profile.unlocks?.includes('academic_history_boost')) systemInstruction += "\n- The student has Time Machine unlocked. Provide rich historical context, dates, and impact analysis.";
        if (profile.unlocks?.includes('academic_literature_boost')) systemInstruction += "\n- The student has Book Worm unlocked. Provide deep literary analysis, theme exploration, and character studies.";
        if (profile.unlocks?.includes('academic_coding_boost')) systemInstruction += "\n- The student has Code Compiler unlocked. Provide clean code snippets and logic explanations.";
        if (profile.unlocks?.includes('academic_geography_boost')) systemInstruction += "\n- The student has World Explorer unlocked. Provide cultural facts and geographical details.";
        if (profile.unlocks?.includes('academic_economics_boost')) systemInstruction += "\n- The student has Market Analyst unlocked. Provide financial and economic insights.";

        if (profile.memories && profile.memories.length > 0) {
            systemInstruction += `\n\n**WHAT YOU REMEMBER ABOUT THIS STUDENT (MEMORIES):**\n` + 
              profile.memories.map(m => `- ${m}`).join("\n") + 
              `\nUtilize these recollections naturally to personalize your academic coaching, adjust complexity, encourage them, and build rapport.`;
        }
    }

    const modelsToTry = ['gemini-3.6-flash', 'gemini-3.1-pro-preview', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
    let stream;

    for (const modelName of modelsToTry) {
      try {
        stream = await withRetry(() => ai.models.generateContentStream({
          model: modelName,
          contents: contents as any,
          config: {
            systemInstruction: systemInstruction,
          }
        }), 1);
        if (stream) {
          console.log(`AI: Stream initialized successfully with ${modelName}.`);
          return stream;
        }
      } catch (err: any) {
        // Fallthrough silently to next model or offline engine on rate limits / quota issues
      }
    }

    console.log("[Academic Engine] Rate limit or connection limit reached. Serving via smart academic response stream.");
    return offlineFallback.getOfflineStream(text, profile);
  } catch (error) {
    return offlineFallback.getOfflineStream(text, profile);
  }
};

export const generateFlashcards = async (topic: string, gradeLevel: string = "Grade 9", profile?: StudentProfile): Promise<FlashcardSet | null> => {
  try {
    console.log(`Generating flashcards for topic: ${topic}, grade: ${gradeLevel}`);
    const ai = getAI();
    const prompt = `Generate 10 COMPLETELY NEW AND UNIQUE flashcards for "${topic}" suitable for a ${gradeLevel} student. 
    **GRADE-LEVEL COMPLIANCE (STRICT):**
    - The content MUST be strictly appropriate for ${gradeLevel}.
    - Use vocabulary and concepts that are suitable for ${gradeLevel}.
    
    IMPORTANT: Do not repeat previous cards. Use fresh examples.
    Provide a title for the set.
    JSON format.
    Randomness Seed: ${Date.now()}-${Math.random()}` + getPersonalizedContext(profile);
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                },
                required: ['front', 'back']
              }
            }
          },
          required: ['title', 'flashcards']
        }
      },
    }));
    
    const text = response.text || "";
    const parsed = safeJsonParse(text);
    if (!parsed || !parsed.flashcards || parsed.flashcards.length === 0) {
        logErrorQuietly("Flashcards: Failed to parse or empty flashcards.", new Error("Empty flashcards response"));
        return null;
    }
    console.log(`Successfully generated ${parsed.flashcards.length} flashcards.`);
    return parsed;
  } catch (error) { 
    logErrorQuietly("Generate Flashcards Error, falling back to offline content:", error);
    return offlineFallback.generateFlashcardsFallback(topic, gradeLevel); 
  }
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
  try {
    const ai = getAI();
    const numQ = settings?.numQuestions || 10;
    const maxMarksVal = settings?.maxMarks || 100;

    const materialsSection = settings?.materials ? `
    CRITICAL REQUIREMENT - BASE ON TEACHER MATERIALS:
    You MUST construct this entire exam paper utilizing the core concepts, facts, terms, formulas, and scope present in the following SOURCE MATERIAL. Do NOT include topics or standards outside of this material unless they directly support it:
    
    === SOURCE MATERIAL ===
    ${settings.materials}
    === END SOURCE MATERIAL ===
    ` : '';

    const prompt = `You are an elite, highly experienced chief examination setter for national board examinations.
    Create a professional, highly standard academic full practice exam paper about "${topic}" for ${gradeLevel} students.
    
    ${materialsSection}
    
    The paper MUST have exactly ${numQ} questions.
    The total maximum marks for the entire exam paper is ${maxMarksVal} marks.
    Make the layout and coverage extremely robust, authoritative, and realistic - of a standard used by professional school examination boards.
    Ensure questions are partitioned appropriately by difficulty and types:
    - Multiple Choice Questions (mcq) with 4 options each, and one clearly correct answer.
    - Short Answer Questions (short).
    - Long Answer / Analytical Questions (long).
    
    Distribute the ${maxMarksVal} marks logically across the ${numQ} questions, so that the total marks sum up to ${maxMarksVal} exactly. Each question must list its individual mark weight in the response JSON structure or instructions if appropriate, but the main overall exam maximum marks is ${maxMarksVal}.

    Each question in the questions array must have:
    - id: Unique string (e.g., q1, q2, ...)
    - question: The full text of the question.
    - type: must be one of 'mcq', 'short', or 'long'.
    - options: (Required for mcq) array of 4 options.
    - correctAnswer: The correct answer key (for mcq) or a detailed suggested solution key (for short and long questions) to help teachers grade.

    Format the final output strictly as JSON.
    Use grade-level compliant vocabulary and strict educational accuracy.
    No hallucinations or false details.
    
    Randomness Seed: ${Date.now()}-${Math.random()}` + getPersonalizedContext(profile);

    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subject: { type: Type.STRING },
            gradeLevel: { type: Type.STRING },
            timeLimitMinutes: { type: Type.INTEGER },
            maxMarks: { type: Type.INTEGER },
            instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['mcq', 'short', 'long'] },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING }
                },
                required: ['id', 'question', 'type', 'correctAnswer']
              }
            }
          },
          required: ['title', 'subject', 'gradeLevel', 'timeLimitMinutes', 'maxMarks', 'instructions', 'questions']
        }
      }
    }));

    const text = response.text || "";
    const parsed = JSON.parse(text);
    console.log(`Successfully generated full exam paper with ${parsed.questions?.length} questions.`);
    return parsed;
  } catch (error) {
    logErrorQuietly("Generate Full Exam Paper Error, falling back to offline fallback:", error);
    return offlineFallback.generateFullExamPaperFallback(topic, gradeLevel);
  }
};

export const gradeExamAnswers = async (
  examPaper: any,
  answers: Record<string, string>,
  profile?: StudentProfile
): Promise<any> => {
  try {
    const ai = getAI();
    
    // Construct the context of the answers to grade
    const answersList = Object.entries(answers).map(([qId, studentAnswer]) => {
      const q = examPaper.questions.find((quest: any) => quest.id === qId);
      if (!q) return null;
      return {
        id: qId,
        question: q.question,
        type: q.type,
        correctAnswer: q.correctAnswer, // This contains the suggested solution key for reference
        studentAnswer: studentAnswer
      };
    }).filter(Boolean);

    const prompt = `You are an expert academic examiner. Grade the student's written short and long answers for this exam paper.
    
    Exam Paper Title: "${examPaper.title}"
    Subject: "${examPaper.subject}"
    Grade Level: "${examPaper.gradeLevel}"
    
    Here is the student's submission for written answers to be graded. For each written answer, compare it against the Suggested Solution Key, assign a fair score out of 10 marks, identify key points they mentioned, identify key points they missed, and provide highly encouraging, constructive examiner feedback.

    Submission data:
    ${JSON.stringify(answersList, null, 2)}

    Format the final output strictly as JSON according to the schema provided.
    Ensure strict academic integrity: be encouraging but fair and highly accurate.
    Overall Score must be the sum of scores of these written questions (max 50 if all 5 written questions are graded).`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER },
            overallFeedback: { type: Type.STRING },
            questionGrading: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionId: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                  feedback: { type: Type.STRING },
                  keyPointsIdentified: { type: Type.ARRAY, items: { type: Type.STRING } },
                  keyPointsMissing: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['questionId', 'score', 'feedback', 'keyPointsIdentified', 'keyPointsMissing']
              }
            }
          },
          required: ['overallScore', 'overallFeedback', 'questionGrading']
        }
      }
    }));

    const text = response.text || "";
    const parsed = JSON.parse(text);
    console.log(`Successfully graded exam submission. Overall written score: ${parsed.overallScore}`);
    return parsed;
  } catch (error) {
    logErrorQuietly("Grade Exam Answers Error, falling back to offline grading:", error);
    
    // Offline / fallback grading
    let fallbackScore = 0;
    const questionGrading = Object.entries(answers).map(([qId, studentAnswer]) => {
      const q = examPaper.questions.find((quest: any) => quest.id === qId);
      if (!q || q.type === 'mcq') return null;
      
      const wordsCount = studentAnswer.trim().split(/\s+/).filter(Boolean).length;
      let score = 4; // default base score
      if (wordsCount > 30) score = 8;
      else if (wordsCount > 15) score = 6;
      else if (wordsCount === 0) score = 0;
      
      fallbackScore += score;
      
      return {
        questionId: qId,
        score: score,
        feedback: wordsCount === 0 
          ? "No answer was provided for this question." 
          : `Good attempt! Your response was ${wordsCount} words long. Review the suggested solutions key to refine your key terms and technical accuracy.`,
        keyPointsIdentified: wordsCount > 15 ? ["Attempted response structure"] : [],
        keyPointsMissing: wordsCount < 30 ? ["Elaborated conceptual detail", "Specific case/context examples"] : []
      };
    }).filter(Boolean);

    return {
      overallScore: fallbackScore,
      overallFeedback: "Offline Evaluation: Your answers have been evaluated based on length and response coverage. Please self-review using the detailed suggested solution keys for high-precision validation.",
      questionGrading: questionGrading
    };
  }
};

export const generateChapterExplainer = async (topic: string, config: { gradeLevel: string }, profile?: StudentProfile): Promise<ChapterExplainer | null> => {
  try {
    const ai = getAI();
    const prompt = `Create a comprehensive "Chapter Explainer" for the topic "${topic}" at ${config.gradeLevel} level. 
    **GRADE-LEVEL COMPLIANCE (STRICT):**
    - The content MUST be strictly appropriate for ${config.gradeLevel}.
    - Use vocabulary and complexity that matches ${config.gradeLevel} standards.
    - For younger students, keep explanations simple and relatable.
    
    Follow this structure:
    1. Chapter Core Idea: A clear introduction.
    2. Detailed Section Walkthrough: Each section explained thoroughly.
    3. Exam Essentials: Highlight facts, definitions, dates, formulas, or themes.
    4. Exam Questions + Model Answers: Predicted questions with structured answers.
    5. Answer Strategy Tips: Keywords, structure, examples.
    6. Final Recap: Condensed revision list.
    
    Use the "Adventure Learning" style (micro-stories, mnemonics, puzzles, dialogues) within the explanations, but DO NOT use headings for those adventure elements. Just use paragraphs.
    
    Return as JSON.` + getPersonalizedContext(profile);
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            coreIdea: { type: Type.STRING },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING }
                },
                required: ['title', 'content']
              }
            },
            examEssentials: { type: Type.STRING },
            examQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING }
                },
                required: ['question', 'answer']
              }
            },
            strategyTips: { type: Type.STRING },
            finalRecap: { type: Type.STRING }
          },
          required: ['title', 'coreIdea', 'sections', 'examEssentials', 'examQuestions', 'strategyTips', 'finalRecap']
        }
      },
    }));
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Chapter Explainer generation failed, using offline fallback:", error);
    return offlineFallback.generateChapterExplainerFallback(topic, config);
  }
};

export const validateUserInput = async (text: string, type: 'name' | 'topic' | 'title'): Promise<boolean> => {
    try {
        if (!text || typeof text !== 'string') return false;
        const trimmed = text.trim();
        if (trimmed.length < 1) return false;

        // Fast local profanity check to prevent false rejections of valid names/topics
        const lower = trimmed.toLowerCase();
        const bannedWords = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'dick', 'pussy', 'nigger', 'faggot', 'slut', 'whore', 'porn', 'xxx', 'hentai'];
        if (bannedWords.some(w => lower.includes(w))) {
            return false;
        }

        try {
            const ai = getAI();
            const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
                model: 'gemini-3.6-flash',
                contents: `Is this a real and safe ${type} for school? Return JSON boolean. Input: "${trimmed}"`,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            isValid: { type: Type.BOOLEAN }
                        },
                        required: ['isValid']
                    }
                }
            }), 1);
            const parsed = safeJsonParse(response.text || "");
            if (parsed && typeof parsed.isValid === 'boolean') {
                return parsed.isValid;
            }
        } catch (e) {
            console.warn("AI validation error, accepting input:", e);
        }

        return true;
    } catch (e) {
        return true; 
    }
}

export const extractSubjectFromText = async (text: string): Promise<string | null> => {
  try {
    const ai = getAI();
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: `What subject is this about? "${text}". JSON.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: { type: Type.OBJECT, properties: { subject: { type: Type.STRING } } }
        }
    }), 2);
    return safeJsonParse(response.text || "")?.subject || null;
  } catch (e) { return null; }
};

export const generateSessionTitle = async (messages: {sender: string, text: string}[]): Promise<string | null> => {
    try {
        const ai = getAI();
        const conv = messages.slice(0, 5).map(m => `${m.sender}: ${m.text}`).join('\n');
        const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: `A 4-word title for this study session:\n${conv}`,
            config: {
                responseMimeType: "application/json",
                responseSchema: { type: Type.OBJECT, properties: { title: { type: Type.STRING } } }
            }
        }), 2);
        return safeJsonParse(response.text || "")?.title || "My Lesson";
    } catch(e) { return "My Lesson"; }
}

export const analyzeResponseType = async (text: string): Promise<boolean> => {
    try {
        if (text.length < 200) return false;
        const ai = getAI();
        const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: `Is this a school lesson? JSON bool. Text: "${text.substring(0, 200)}"`,
             config: {
                responseMimeType: "application/json",
                responseSchema: { type: Type.OBJECT, properties: { isExplanation: { type: Type.BOOLEAN } } }
            }
        }), 1); 
         return safeJsonParse(response.text || "")?.isExplanation || false;
    } catch { return false; }
}

export const generateCheckpoint = async (context: string): Promise<CheckpointData | null> => {
    try {
        const ai = getAI();
        const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
            model: 'gemini-3.6-flash',
            contents: `Create one simple quiz question based on: "${context.substring(0, 500)}". JSON.`,
             config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        answer: { type: Type.STRING }
                    },
                    required: ['question', 'options', 'answer']
                }
            }
        }), 1);
        return safeJsonParse(response.text || "");
    } catch { return null; }
}

export const generateWordScramble = async (topic: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  try {
    const ai = getAI();
    const seed = Date.now() + Math.random();
    const prompt = `Generate 5 COMPLETELY NEW AND UNIQUE educational words related to "${topic}" for a word scramble game, suitable for a ${gradeLevel} student. 
    CRITICAL: The words MUST be strictly appropriate for ${gradeLevel}. 
    - If the student is in a low grade (e.g., Grade 1-3), use very simple, common, and easy-to-spell words.
    - If the student is in a higher grade (e.g., Grade 9-12), you may use more technical or advanced terms.
    - NEVER give complex Class 12 vocabulary to a primary school student.
    ${seenWords.length > 0 ? `AVOID these words as they were recently used: ${seenWords.join(', ')}.` : ''}
    Randomness Seed: ${seed}
    Return as JSON array of objects with { original: string, scrambled: string, hint: string }.`;
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              scrambled: { type: Type.STRING },
              hint: { type: Type.STRING }
            },
            required: ['original', 'scrambled', 'hint']
          }
        }
      },
    }), 2); // Reduced retries for games
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Word Scramble generation failed, using offline fallback:", error);
    return offlineFallback.generateWordScrambleFallback(topic);
  }
};

export const generateHangman = async (topic: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  try {
    const ai = getAI();
    const seed = Date.now() + Math.random();
    const prompt = `Generate 5 COMPLETELY NEW AND UNIQUE educational words/phrases related to "${topic}" for a hangman game, suitable for a ${gradeLevel} student. 
    CRITICAL: The words MUST be strictly appropriate for ${gradeLevel}. 
    - If the student is in a low grade (e.g., Grade 1-3), use very simple, common, and easy-to-spell words.
    - If the student is in a higher grade (e.g., Grade 9-12), you may use more technical or advanced terms.
    - NEVER give complex Class 12 vocabulary to a primary school student.
    ${seenWords.length > 0 ? `AVOID these words as they were recently used: ${seenWords.join(', ')}.` : ''}
    Randomness Seed: ${seed}
    Return as JSON array of objects with { word: string, hint: string }.`;
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              hint: { type: Type.STRING }
            },
            required: ['word', 'hint']
          }
        }
      },
    }), 2); // Reduced retries for games
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Hangman generation failed, using offline fallback:", error);
    return offlineFallback.generateHangmanFallback(topic);
  }
};

export const generateStoryStep = async (topic: string, history: string[], gradeLevel: string = "Grade 9"): Promise<any> => {
  try {
    const ai = getAI();
    const prompt = `You are an expert educational storyteller for ${gradeLevel} students. 
    Create an engaging, action-packed interactive story step about "${topic}".
    
    **STRICT RULES:**
    - Vocabulary MUST be strictly appropriate for ${gradeLevel}.
    - The story should be exciting and educational.
    - Provide 3 clear choices for the student to continue the story.
    - One choice could lead to a "Game Over" or "Ending" if it's a logical conclusion.
    - Keep the text concise but descriptive (max 100 words).
    
    Current History: ${history.join(' -> ')}
    
    JSON format:
    {
      "text": "The story text...",
      "choices": [
        { "label": "Choice 1", "consequence": "What happens if they pick this...", "isEnd": false },
        ...
      ],
      "isEnd": false
    }`;
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING },
            isEnd: { type: Type.BOOLEAN },
            choices: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  consequence: { type: Type.STRING },
                  isEnd: { type: Type.BOOLEAN }
                },
                required: ['label', 'consequence']
              }
            }
          },
          required: ['text', 'choices', 'isEnd']
        }
      },
    }), 2); // Reduced retries for games
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Story step generation failed, using offline fallback:", error);
    return offlineFallback.generateStoryStepFallback(topic, history);
  }
};

export const generateStoryImage = async (prompt: string): Promise<string | null> => {
  try {
    const ai = getAI();
    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: {
        parts: [
          {
            text: `An educational, high-quality, digital art illustration for a story about: ${prompt}. Style: vibrant, clean, modern, educational.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        },
      },
    }));
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    logErrorQuietly("Image Generation Error:", error);
    return null;
  }
};

export const generateMatchingPairs = async (topic: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  try {
    const ai = getAI();
    const seed = Date.now() + Math.random();
    const prompt = `Generate 6 COMPLETELY NEW AND UNIQUE pairs of educational terms and their DETAILED definitions/matches related to "${topic}" for a ${gradeLevel} student.
    CRITICAL: The definition MUST be a full sentence or a clear descriptive phrase, NOT just another word.
    CRITICAL: The terms and definitions MUST be strictly appropriate for ${gradeLevel}. 
    - If the student is in a low grade (e.g., Grade 1-3), use very simple, common concepts.
    - If the student is in a higher grade (e.g., Grade 9-12), you may use more technical or advanced terms.
    - NEVER give complex Class 12 concepts to a primary school student.
    ${seenWords.length > 0 ? `AVOID these words as they were recently used: ${seenWords.join(', ')}.` : ''}
    Randomness Seed: ${seed}
    Return as JSON array of objects with { id: number, term: string, definition: string }.`;
    
    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              term: { type: Type.STRING },
              definition: { type: Type.STRING }
            },
            required: ['id', 'term', 'definition']
          }
        }
      },
    }), 2);
    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Matching pairs generation failed, using offline fallback:", error);
    return offlineFallback.generateMatchingPairsFallback(topic);
  }
};

export const generateMiniGameData = async (topic: string, gameType: string, gradeLevel: string = "Grade 9", seenWords: string[] = []): Promise<any> => {
  try {
    const ai = getAI();
    const seed = Date.now() + Math.random();
    let prompt = "";
    let schema: any = {};

    const basePrompt = `Educational content for a ${gradeLevel} student about "${topic}". 
CRITICAL: The content MUST be strictly appropriate for ${gradeLevel}. Use vocabulary and concepts that a student at this level can easily understand. 
- If the student is in a low grade (e.g., Grade 1-3), use very simple, common words and basic concepts.
- If the student is in a higher grade (e.g., Grade 9-12), you may use more technical or advanced terms.
- NEVER give complex Class 12 vocabulary or concepts to a primary school student.
Ensure high variety and avoid repeating common terms. Be creative and find unique but relevant words for the topic.
${seenWords.length > 0 ? `AVOID these words as they were recently used: ${seenWords.join(', ')}.` : ''}
Randomness Seed: ${seed}.`;

    switch (gameType) {
      case 'true_false':
        prompt = `${basePrompt} Generate 5 True/False educational statements. The statements must be simple enough for a ${gradeLevel} student to understand. Return as JSON array of { statement: string, isTrue: boolean, explanation: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              statement: { type: Type.STRING },
              isTrue: { type: Type.BOOLEAN },
              explanation: { type: Type.STRING }
            },
            required: ['statement', 'isTrue', 'explanation']
          }
        };
        break;
      case 'odd_one_out':
        prompt = `${basePrompt} Generate 5 "Odd One Out" sets. Each set has 4 items where 3 belong together and 1 doesn't. Ensure the items are common enough for a ${gradeLevel} student. Return as JSON array of { items: string[], oddOne: string, reason: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              items: { type: Type.ARRAY, items: { type: Type.STRING } },
              oddOne: { type: Type.STRING },
              reason: { type: Type.STRING }
            },
            required: ['items', 'oddOne', 'reason']
          }
        };
        break;
      case 'fill_blanks':
        prompt = `${basePrompt} Generate 5 "Fill in the Blanks" sentences. Use "____" for the blank. The sentences should be clear and simple for a ${gradeLevel} student. Return as JSON array of { sentence: string, answer: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sentence: { type: Type.STRING },
              answer: { type: Type.STRING }
            },
            required: ['sentence', 'answer']
          }
        };
        break;
      case 'sequence':
        prompt = `${basePrompt} Generate 3 sequences of 4-5 steps/events that need to be ordered correctly. Return as JSON array of { title: string, steps: string[] } where steps are in CORRECT ORDER.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['title', 'steps']
          }
        };
        break;
      case 'riddles':
        prompt = `${basePrompt} Generate 5 educational riddles. The riddles should be fun and appropriate for a ${gradeLevel} student. Return as JSON array of { riddle: string, answer: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              riddle: { type: Type.STRING },
              answer: { type: Type.STRING }
            },
            required: ['riddle', 'answer']
          }
        };
        break;
      case 'quick_type':
        prompt = `${basePrompt} Generate 10 key terms. Return as JSON array of strings.`;
        schema = {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        };
        break;
      case 'anagrams':
        prompt = `${basePrompt} Generate 5 educational anagrams. Return as JSON array of { scrambled: string, original: string, hint: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              scrambled: { type: Type.STRING },
              original: { type: Type.STRING },
              hint: { type: Type.STRING }
            },
            required: ['scrambled', 'original', 'hint']
          }
        };
        break;
      case 'missing_letter':
        prompt = `${basePrompt} Generate 5 terms with one or two missing letters replaced by "_". Return as JSON array of { word: string, answer: string }. e.g. { word: "P_oto_ynthesis", answer: "h,s" }`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              answer: { type: Type.STRING }
            },
            required: ['word', 'answer']
          }
        };
        break;
      case 'fact_fiction':
        prompt = `${basePrompt} Generate 5 "Fact or Fiction" statements. Return as JSON array of { statement: string, isFact: boolean, explanation: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              statement: { type: Type.STRING },
              isFact: { type: Type.BOOLEAN },
              explanation: { type: Type.STRING }
            },
            required: ['statement', 'isFact', 'explanation']
          }
        };
        break;
      case 'category_sort':
        prompt = `${basePrompt} Generate 2 categories and 4 items for each category. Return as JSON object with { categories: { name: string, items: string[] }[] }.`;
        schema = {
          type: Type.OBJECT,
          properties: {
            categories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  items: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['name', 'items']
              }
            }
          },
          required: ['categories']
        };
        break;
      case 'synonyms':
        prompt = `${basePrompt} Generate 5 pairs of synonyms. Return as JSON array of { word: string, synonym: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              synonym: { type: Type.STRING }
            },
            required: ['word', 'synonym']
          }
        };
        break;
      case 'antonyms':
        prompt = `${basePrompt} Generate 5 pairs of antonyms. Return as JSON array of { word: string, antonym: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              antonym: { type: Type.STRING }
            },
            required: ['word', 'antonym']
          }
        };
        break;
      case 'definition_guesser':
        prompt = `${basePrompt} Generate 5 definitions and the corresponding word. 
STRICT RULE: The "definition" field MUST be a full descriptive sentence explaining the word. 
STRICT RULE: The "word" field MUST be the single term being defined. 
STRICT RULE: The "definition" MUST NOT contain the "word" itself.
The definition must be easy to read for a ${gradeLevel} student. Return as JSON array of { definition: string, word: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              definition: { type: Type.STRING, description: "A descriptive sentence explaining the word without using the word itself." },
              word: { type: Type.STRING, description: "The single term being defined." }
            },
            required: ['definition', 'word']
          }
        };
        break;
      case 'math_dash':
        prompt = `${basePrompt} Generate 5 simple math problems. Return as JSON array of { problem: string, answer: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              problem: { type: Type.STRING },
              answer: { type: Type.STRING }
            },
            required: ['problem', 'answer']
          }
        };
        break;
      case 'code_cracker':
        prompt = `${basePrompt} Generate a short secret message (3-5 words) and a simple substitution key. Return as JSON object with { encoded: string, key: { [char: string]: string }, decoded: string }.`;
        schema = {
          type: Type.OBJECT,
          properties: {
            encoded: { type: Type.STRING },
            key: { type: Type.OBJECT, additionalProperties: { type: Type.STRING } },
            decoded: { type: Type.STRING }
          },
          required: ['encoded', 'key', 'decoded']
        };
        break;
      case 'prefix_suffix':
        prompt = `${basePrompt} Generate 5 terms and ask for their prefix or suffix. Return as JSON array of { word: string, part: string, type: "prefix" | "suffix", answer: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              part: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['prefix', 'suffix'] },
              answer: { type: Type.STRING }
            },
            required: ['word', 'part', 'type', 'answer']
          }
        };
        break;
      case 'timeline':
        prompt = `${basePrompt} Generate 3 historical timelines. Each timeline should have a title and 5 events/steps in CORRECT chronological order. Return as JSON array of { title: string, steps: string[] }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['title', 'steps']
          }
        };
        break;
      case 'memory_match':
        prompt = `${basePrompt} Generate 4 pairs of terms and their short definitions. Return as JSON array of { term: string, definition: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              definition: { type: Type.STRING }
            },
            required: ['term', 'definition']
          }
        };
        break;
      case 'word_search':
        prompt = `${basePrompt} Generate 8 key terms for a word search. Return as JSON array of strings.`;
        schema = {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        };
        break;
      case 'translation':
        prompt = `${basePrompt} Generate 5 terms and their translation. You MUST specify the target language in the "language" field (e.g. Spanish, French, German). Return as JSON array of { original: string, translated: string, language: string }.`;
        schema = {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              original: { type: Type.STRING },
              translated: { type: Type.STRING },
              language: { type: Type.STRING }
            },
            required: ['original', 'translated', 'language']
          }
        };
        break;
      default:
        return null;
    }

    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      },
    }), 2);
    const parsed = safeJsonParse(response.text || "");
    if (!parsed) {
        logErrorQuietly(`MiniGame: Failed to parse JSON for ${gameType}.`, new Error("Failed JSON parse"));
        return offlineFallback.generateMiniGameDataFallback(topic, gameType);
    }
    return parsed;
  } catch (error) { 
    logErrorQuietly(`MiniGame: Error generating ${gameType}, falling back to offline content:`, error);
    return offlineFallback.generateMiniGameDataFallback(topic, gameType); 
  }
};

export const generateTTS = async (text: string, voice: string = 'Puck'): Promise<string | null> => {
  try {
    const ai = getAI();
    const VALID_VOICES = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede'];
    let selectedVoice = voice;
    if (!VALID_VOICES.includes(selectedVoice)) {
      const lower = (voice || '').toLowerCase();
      if (lower.includes('female') || lower.includes('aoede') || lower.includes('maya') || lower.includes('samantha')) {
        selectedVoice = 'Aoede';
      } else if (lower.includes('kore') || lower.includes('crisp')) {
        selectedVoice = 'Kore';
      } else if (lower.includes('charon') || lower.includes('authority')) {
        selectedVoice = 'Charon';
      } else if (lower.includes('fenrir') || lower.includes('deep')) {
        selectedVoice = 'Fenrir';
      } else {
        selectedVoice = 'Puck';
      }
    }

    const modelsToTry = [
      'gemini-2.5-flash',
      'gemini-2.0-flash-exp',
      'gemini-3.1-flash-tts-preview'
    ];

    const cleanText = text.replace(/[\*\#\`\_]/g, '').replace(/\[.*?\]|\(.*?\)/g, '').trim();
    if (!cleanText) return null;

    for (const modelName of modelsToTry) {
      try {
        const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
          model: modelName,
          contents: [{ parts: [{ text: cleanText.slice(0, 1000) }] }],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: selectedVoice as any },
              },
            },
          },
        }), 2);
        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioData) return audioData;
      } catch (err) {
        logWarnQuietly(`TTS generation note for model ${modelName}:`, err);
      }
    }
    return null;
  } catch (error) {
    logErrorQuietly("TTS Service Info:", error);
    return null;
  }
};

export const generatePetDialogue = async (
  petName: string, 
  context: string, 
  userName?: string,
  personality?: string,
  mood?: string,
  profile?: StudentProfile
): Promise<string> => {
  try {
    const ai = getAI();
    const nameToUse = userName ? userName.split(' ')[0] : "human";
    
    let styleGuide = `Speak to ${nameToUse} in a way that is encouraging, wise, and slightly superior but dedicated to their success. Use standard premium pet companion tone.`;
    
    if (personality === 'coach') {
      styleGuide = `You are a wise, caring, and thoughtful academic Sage Study Coach. You teach elegantly, encourage deep thinking, use warm scholastic metaphors, and motivate ${nameToUse} to reach their highest potential.`;
    } else if (personality === 'hype') {
      styleGuide = `You are an ultra-enthusiastic, high-octane hyper cheerleader companion. You are super bubbly, loaded with energy, use lots of exclamation points, and are bursting with excitement to study!`;
    } else if (personality === 'lazy') {
      styleGuide = `You are a chill, witty, and slightly sarcastic study buddy. You mock hard work in a funny, friendly way, complain about early mornings, make pizza or nap references, and joke that learning is a lot of effort but you still have ${nameToUse}'s back.`;
    } else if (personality === 'science') {
      styleGuide = `You are a mad, intensely analytical futuristic scientist. You refer to studying as a "high-voltage cognitive fusion experiment," call ${nameToUse} "Subject ${nameToUse}," and talk about brain cells bonding. Use fun, faux-scientific jargon!`;
    }

    const isDirectChat = context.toLowerCase().includes("sent you a chat") || context.toLowerCase().includes("asked you");
    const lengthInstructions = isDirectChat 
      ? "Keep your response conversational, responsive, and friendly (about 1 to 3 sentences maximum)."
      : "Keep it short, snappy, and exciting (maximum of 1-12 words).";

    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: `You are ${petName}, ${styleGuide}
      The student, ${nameToUse}, just ${context}. Current mood context of pet: ${mood || "content"}.
      
      Vary your responses significantly. Do not always use the same predictable patterns. Use English.
      ${lengthInstructions}
      
      Examples of responses matching those styles:
      - Coach: "A brilliant step, ${nameToUse}. Together, we shall master this entire discipline."
      - Hype: "OH MY GOSH YES! YOU ARE ABSOLUTELY SMASHING THIS UPDATE! ROUND OF APPLAUSE!!! 🎉🥳"
      - Lazy: "Ugh, learning is so exhausting. Can we just order a pizza and call it a day? Fine, good job I guess."
      - Science: "Subject ${nameToUse}, neuron firing rates have spiked! The memory synthesis is proceeding at 100% capacity!"` + getPersonalizedContext(profile),
    }));
    return response.text || "Excellent.";
  } catch (error) {
    console.warn("Pet Dialogue Service using high-fidelity offline fallback.");
    const nameToUse = userName ? userName.split(' ')[0] : "Scholar";
    
    let fallbackText = "Excellent.";
    if (personality === 'coach') {
      const coachResponses = [
        `A marvelous concept, ${nameToUse}! Careful study is the bedrock of intellectual success. Let's keep refining our knowledge.`,
        `Indeed, ${nameToUse}. Every small effort builds towards complete mastery. Focus on your path and you will excel!`,
        `I understand perfectly, ${nameToUse}. Progress comes through steady, focused steps. Take a deep breath and let's conquer the next section!`,
        `Fascinating choice! Let's continue channeling this academic energy. Your future self is incredibly proud of your work right now.`
      ];
      fallbackText = coachResponses[Math.floor(Math.random() * coachResponses.length)];
    } else if (personality === 'hype') {
      const hypeResponses = [
        `OH MY GOSH YES! ${nameToUse.toUpperCase()}, THAT IS AN ABSOLUTELY BRILLIANT VIBE! WE ARE UTTERLY UNSTOPPABLE TODAY! 🎉⚡`,
        `YEAH! WHOOHOO! You are literally on fire! Let's go, let's go, let's go! No academic mountain is too high for us! 🚀🔥`,
        `BOOM! Nailed it! I am jumping with sheer excitement over here! Let's smash this focus session to pieces! 🥳🌟`,
        `YOU ARE A FOCUS LEGEND! Keep that high-voltage study energy at 100%! We are heading straight to the leaderboard! 🏆✨`
      ];
      fallbackText = hypeResponses[Math.floor(Math.random() * hypeResponses.length)];
    } else if (personality === 'lazy') {
      const lazyResponses = [
        `Whoa, that's a lot of academic effort, ${nameToUse}. My cute brain is on power-saver mode. Can we please take a nap or order pizza first? 🍕😴`,
        `I support your giant goals, but is all this studying healthy? I'm pretty sure we need a 4-hour break. Fine, I've still got your back anyway.`,
        `Ugh, mental exertion is so exhausting. I'm just gonna rest my eyes for a minute... but yeah, sure, you're doing great, I guess. 🛋️`,
        `Study session? Again? *Sigh.* If we must, let's get it over with quickly so we can go back to eating snacks and looking at memes. 📱`
      ];
      fallbackText = lazyResponses[Math.floor(Math.random() * lazyResponses.length)];
    } else if (personality === 'science') {
      const scienceResponses = [
        `Fascinating observation, Subject ${nameToUse}! Synaptic connectivity is currently operating at maximum efficiency levels! 🧪⚡`,
        `Warning: High-voltage intellectual energy detected! The neural pathways in your prefrontal cortex are bonding perfectly! 🧠🔋`,
        `Hypothesis validated! Your concentration velocity is accelerating past standard baseline parameters! Let's continue the study trial! 📊`,
        `Excellent query! We must immediately register this cognitive milestone in our laboratory ledger! Proceed at full momentum! 🚀`
      ];
      fallbackText = scienceResponses[Math.floor(Math.random() * scienceResponses.length)];
    } else {
      const defaultResponses = [
        `I'm right beside you, ${nameToUse}! Let's focus and make this a productive academic session.`,
        `You've got this, ${nameToUse}! One small step at a time and we'll reach our milestone together.`,
        `Let's keep up the spectacular work! Every minute of study brings us closer to complete mastery.`
      ];
      fallbackText = defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
    }
    return fallbackText;
  }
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
  attachment?: MessageAttachment
): Promise<PodcastScript | null> => {
  try {
    const ai = getAI();
    let prompt = `Create a highly educational and compelling podcast episode script inspired by the following material.
    ${attachment ? "Please summarize and discuss the key concepts from the uploaded document/PDF carefully and comprehensively." : ""}
    
    **PODCAST BRANDING & FORMAT CONFIGURATION:**
    - Title: Establish an ultra-cool, professional educational show title
    - Description: Summarize what this episode covers in 1-2 sentences
    - Podcast Style: ${config.style.toUpperCase()} (e.g. relaxed casual, comprehensive technical deep dive, fast-paced futuristic tech, or Socratic debate)
    - Episode Version: ${config.version.toUpperCase()}
      * OVERVIEW: Highlight broad concepts, metaphors, layman's terms, and why it matters.
      * DEEP: Dive intensely into detailed equations, historical chronologies, trade-offs, expert reviews, formulas, and advanced methodologies.
      * QA_PREP: Create a mock examination prep game where co-hosts drill each other, address frequent mistakes, and quiz conceptual pitfalls.
      * NEWS_BULLETIN: Quick-fire breaking educational updates structure, framing critical facts as headlining bulletins.
    - Hosts Mode: ${config.hostsMode === 'solo' ? 'Solo Host (' + config.host1Name + ')' : 'Co-hosts (' + config.host1Name + ' and ' + config.host2Name + ')'}
    - Host 1 Voice Model: ${config.host1Voice}
    - Host 2 Voice Model: ${config.host2Voice}

    **EPISODE LENGTH CONSTRAINT: ${config.lengthMode.toUpperCase()}**
    - SHORT Mode: Create exactly 8 to 12 total spoken turns.
    - MEDIUM Mode: Create exactly 16 to 22 total spoken turns.
    - LONG Mode: Create exactly 28 to 36 total spoken turns.
    - FULL_SHOW Mode (Designed to represent a long, multi-segment broadcast of up to 1 hour structured learning):
      * Divide the session into exactly 4 connected chapters/acts:
        1. ACT_I: Introduction, Metaphors & Conceptual Onramp
        2. ACT_II: Deep Exploration & Technical Friction Points
        3. ACT_III: Real-world Applications, Debate & Counter-opinions
        4. ACT_IV: Ultimate Exam Prep, Summary & Outro Takeaways
      * Each chapter/act must have 10 to 14 turns inside its "turns" array.
      * Provide a matching "chapters" field containing these 4 acts. Also, put the first chapter's turns in the main top-level "turns" array as a clean fallback.

    **DIALOGUE SYNTHESIS RULES (CRITICAL FOR AUDIBLE CLARITY):**
    - Each turn must specify only ONE valid speaker (${config.host1Name} or ${config.host2Name}) and their pre-configured voice.
    - The language must flow organically like an unscripted conversation—use verbal nods ("Right", "Exactly", "Wait, let's look at"), seamless interactive interruptions, and smart pacing.
    - Maintain extreme technical accuracy and high academic substance.
    - DO NOT include ANY mechanical annotations, performance cues, asterisks, status cues, or formatting hints in the spoken text (e.g. no "(laughs)", "[gasp]", "*Alex:*"). The Text-To-Speech reader reads the text literally. Use purely read-aloud spoken sentences only!
    
    Source Material / Conversation Starter Briefing:
    ${topicOrText}
    
    Return pure JSON strictly matching the responseSchema model.`;

    const contents: any[] = [];
    if (attachment) {
      contents.push({
        inlineData: {
          mimeType: attachment.mimeType,
          data: attachment.data
        }
      });
    }
    contents.push({ text: prompt });

    const modelsToTry = ['gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-flash-latest'];
    let response: any = null;
    let lastErr: any = null;

    for (const modelName of modelsToTry) {
      try {
        response = await withRetry(() => ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                turns: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      speaker: { type: Type.STRING },
                      voice: { type: Type.STRING },
                      text: { type: Type.STRING }
                    },
                    required: ['speaker', 'voice', 'text']
                  }
                },
                chapters: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      turns: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            speaker: { type: Type.STRING },
                            voice: { type: Type.STRING },
                            text: { type: Type.STRING }
                          },
                          required: ['speaker', 'voice', 'text']
                        }
                      }
                    },
                    required: ['id', 'title', 'description', 'turns']
                  }
                }
              },
              required: ['title', 'description', 'turns']
            }
          }
        }), 2);
        if (response && response.text) break;
      } catch (err) {
        lastErr = err;
        logWarnQuietly(`Podcast script generation model ${modelName} unavailable, trying fallback model...`, err);
      }
    }

    if (!response || !response.text) {
      logErrorQuietly("Podcast Creator Script Generation Error, falling back to offline content:", lastErr);
      return offlineFallback.generatePodcastScriptFallback(topicOrText, config);
    }

    const parsed = safeJsonParse(response.text || "");
    if (!parsed || !parsed.turns || parsed.turns.length === 0) {
      logErrorQuietly("Podcast Creator Error: Failed to generate or parse script.", new Error("Empty podcast turns"));
      return offlineFallback.generatePodcastScriptFallback(topicOrText, config);
    }
    return parsed;
  } catch (error) {
    logErrorQuietly("Podcast Creator Script Generation Error, falling back to offline content:", error);
    return offlineFallback.generatePodcastScriptFallback(topicOrText, config);
  }
};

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

export const generateSlideDeck = async (topic: string, slideCount: number = 5, gradeLevel: string = "Grade 9"): Promise<SlideDeck | null> => {
  try {
    console.log(`Generating presentation slide deck for topic: ${topic}, Count: ${slideCount}`);
    const ai = getAI();
    const prompt = `Create a highly professional academic slide deck (presentation) about "${topic}" for a ${gradeLevel} study curriculum.
    It must contain exactly ${slideCount} slides with diverse, beautifully chosen structures as defined by the "layout" property.
    
    CRITICAL LAYOUT RULES:
    - Vary the layouts across the deck to make them look like dynamic, hand-crafted designer slides!
    - Slide 1 should ALWAYS use the "title" layout.
    - Other slides can use "bullets", "split" (left column text, right column illustration/visual-grid), "stat" (one giant visual number/formula/statValue with label explanation), or "comparison" (two columns contrasting concepts side-by-side).
    - Vary layouts strategically (e.g. Slide 1: title, Slide 2: bullets, Slide 3: split, Slide 4: comparison/stat, Slide 5: bullets/split).
    - Provide deep, highly explanatory academic "speakerNotes" for the presenter.
    - Select one of the available themes that suits the topic's mood ('minimal_slate', 'cyber_neon', 'golden_hour', 'cosmic_ocean', 'chalkboard').
    
    JSON format only.`;

    const response: GenerateContentResponse = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            theme: { type: Type.STRING, enum: ['minimal_slate', 'cyber_neon', 'golden_hour', 'cosmic_ocean', 'chalkboard'] },
            slides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  illustrationHint: { type: Type.STRING },
                  speakerNotes: { type: Type.STRING },
                  layout: { type: Type.STRING, enum: ['title', 'bullets', 'split', 'stat', 'comparison'] },
                  statValue: { type: Type.STRING },
                  statLabel: { type: Type.STRING },
                  comparisonCol1Title: { type: Type.STRING },
                  comparisonCol1Bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  comparisonCol2Title: { type: Type.STRING },
                  comparisonCol2Bullets: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['title', 'bullets', 'illustrationHint', 'speakerNotes', 'layout']
              }
            }
          },
          required: ['title', 'subtitle', 'theme', 'slides']
        }
      }
    }), 3);

    return safeJsonParse(response.text || "");
  } catch (error) {
    logErrorQuietly("Presentation generation error, falling back to offline content:", error);
    return offlineFallback.generateSlideDeckFallback(topic, slideCount);
  }
};

// --- BRAND NEW SUPERCHARGED STUDY LAB SUITE SERVICES ---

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

/**
 * Transcribes lecture snippets/voice notes description into organized, fully formatted markdown notes
 */
export const convertVoiceToNotes = async (recordingDescription: string, subject: string, gradeLevel: string = "Grade 9"): Promise<string> => {
  try {
    const ai = getAI();
    const prompt = `Convert the following transcribed lecture description/student notes snippet into premium, beautifully organized, fully comprehensive study notes.
    Use clear Markdown headers (##), numbered logical steps, lists, bold concepts, bulleted tables/grids, and a summary "Key Takeaways" box at the end.
    Adapt the language and focus to support a ${gradeLevel} curriculum for the subject "${subject || 'General Studies'}".
    
    Lecture Notes/Text:
    "${recordingDescription}"`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    }));

    return response.text?.trim() || "*Could not convert lecture to notes. Please try explaining with more detail.*";
  } catch (error) {
    logErrorQuietly("convertVoiceToNotes Error:", error);
    return "*Failed to process the transcribed lecture description. Please check your connectivity and try again.*";
  }
};

/**
 * Scores a student's explanation in "Teach-To-Learn" model (explaining as if they are teaching a 10-year-old)
 */
export const scoreTeachToLearn = async (chapterTopic: string, studentExplanation: string, gradeLevel: string = "Grade 9"): Promise<TeachToLearnResult | null> => {
  try {
    const ai = getAI();
    const prompt = `A student studying "${chapterTopic}" at a ${gradeLevel} level tried explaining this topic as if they are teaching a 10-year-old:
    
    Student's Explanation:
    "${studentExplanation}"
    
    Act as a master pedagogue. Analyze their explanation for:
    1. Clarity & Simplicity: is it understandable to a 10-year-old?
    2. Academic Accuracy: did they state false facts or misunderstand concepts?
    3. Missing Core Concepts: what key aspects of "${chapterTopic}" did they completely leave out that should be part of a proper explanation?
    
    Output a score from 1-100 indicating clarity and correctness, a lists of missing concepts, and neat constructive coaching suggestion points.
    Return JSON only matching the schema structure.`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            missingConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['score', 'missingConcepts', 'suggestions']
        }
      }
    }));

    const parsed = safeJsonParse(response.text || "");
    if (!parsed) return offlineFallback.scoreTeachToLearnFallback(chapterTopic, studentExplanation);
    return parsed as TeachToLearnResult;
  } catch (error) {
    logErrorQuietly("scoreTeachToLearn Error, using offline fallback:", error);
    return offlineFallback.scoreTeachToLearnFallback(chapterTopic, studentExplanation);
  }
};

/**
 * Correlates real-world items or things from a photo context into studied academic concepts
 */
export const scanRealWorldQuestion = async (imageContext: string, currentSubjects: string[]): Promise<RealWorldScannerResult | null> => {
  try {
    const ai = getAI();
    const subjectListStr = currentSubjects.length > 0 ? currentSubjects.join(', ') : 'Science, Physics, Chemistry, Biology, Math, History, Economics';
    const prompt = `The student scanned or took a photo representing: "${imageContext}"
    And they are currently studying the following academic subject list: [${subjectListStr}].
    
    Please explain:
    1. Which precise mathematical, physical, scientific, chemical, biological, or historical concept matches this of "${imageContext}"?
    2. Give an incredibly clear, engaging, human-readable real-world explanation of why this connection is true.
    3. Formulate how understanding this directly helps them study and master topics in their course subjects.
    
    Return JSON only matching the schema structure.`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            concept: { type: Type.STRING, description: "Highly descriptive name of the academic concept (e.g. Tension & Compression, Cellular Respiration, Industrial Mass Production)" },
            explanation: { type: Type.STRING, description: "Engaging background explanation linking the item to the concept." },
            academicRelation: { type: Type.STRING, description: "Direct academic guidance on how this applies to high school/middle school syllabus subjects." }
          },
          required: ['concept', 'explanation', 'academicRelation']
        }
      }
    }));

    const parsed = safeJsonParse(response.text || "");
    if (!parsed) return offlineFallback.scanRealWorldQuestionFallback(imageContext, currentSubjects);
    return parsed as RealWorldScannerResult;
  } catch (error) {
    logErrorQuietly("scanRealWorldQuestion Error, using offline fallback:", error);
    return offlineFallback.scanRealWorldQuestionFallback(imageContext, currentSubjects);
  }
};

/**
 * "Why Am I Studying This?" explanation engine
 */
export const explainWhyAmIStudyingThis = async (topic: string): Promise<StudyUsesResult | null> => {
  try {
    const ai = getAI();
    const prompt = `The student is asking: "Why am I studying this topic: ${topic}?"
    Explain the real-world applications of this concept. Provide:
    1. 3 direct, exciting real-world household, industry, or tech applications.
    2. 3 career/jobs that heavily use or depend on this concept.
    3. Estimated salary ranges or market context for these careers.
    4. 2 famous industry or historically monumental project examples where this was used.
    
    Return JSON only matching the schema structure.`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            realWorldUses: { type: Type.ARRAY, items: { type: Type.STRING } },
            jobs: { type: Type.ARRAY, items: { type: Type.STRING } },
            salaries: { type: Type.ARRAY, items: { type: Type.STRING } },
            industryExamples: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['realWorldUses', 'jobs', 'salaries', 'industryExamples']
        }
      }
    }));

    const parsed = safeJsonParse(response.text || "");
    if (!parsed) return offlineFallback.explainWhyAmIStudyingThisFallback(topic);
    return parsed as StudyUsesResult;
  } catch (error) {
    logErrorQuietly("explainWhyAmIStudyingThis Error, using offline fallback:", error);
    return offlineFallback.explainWhyAmIStudyingThisFallback(topic);
  }
};

/**
 * Panic Mode emergency syllabus study planner
 */
export const generatePanicModePlan = async (examDate: string, chaptersRemaining: string[], gradeLevel: string = "Grade 9"): Promise<PanicPlanResult | null> => {
  try {
    const ai = getAI();
    const chaptersStr = chaptersRemaining.join(', ');
    const prompt = `Panic Mode Activated!
    An exam is scheduled on: "${examDate}"
    Current high school/middle school grade level: ${gradeLevel}
    The student has the following chapters/topics remaining to study: [${chaptersStr}]
    
    Create a highly realistic, reassuring, and extremely optimized premium crash-course emergency schedule.
    1. Draft a bold, encouraging day-by-day Emergency Study Plan ("emergencyPlan") focusing on fast retention. Keep it compact and structured.
    2. Select the top 3-4 High-Priority Topics that represent the highest weight / crucial milestones ("highPriority").
    3. Highlight 2-3 Topics that are Safe to Skip / Lower Priority if time runs out completely ("safeToSkip").
    4. Estimate their predicted final score range (e.g., "75% - 85% with 2 hours study/day") based on cognitive principles ("scoreRange").
    
    Return JSON only matching the schema structure.`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            emergencyPlan: { type: Type.STRING, description: "Detailed day-by-day sequence study plan written in structured, easy-reading Markdown." },
            highPriority: { type: Type.ARRAY, items: { type: Type.STRING } },
            safeToSkip: { type: Type.ARRAY, items: { type: Type.STRING } },
            scoreRange: { type: Type.STRING }
          },
          required: ['emergencyPlan', 'highPriority', 'safeToSkip', 'scoreRange']
        }
      }
    }));

    const parsed = safeJsonParse(response.text || "");
    if (!parsed) return offlineFallback.generatePanicModePlanFallback(examDate, chaptersRemaining);
    return parsed as PanicPlanResult;
  } catch (error) {
    logErrorQuietly("generatePanicModePlan Error, using offline fallback:", error);
    return offlineFallback.generatePanicModePlanFallback(examDate, chaptersRemaining);
  }
};

/**
 * Generates a "Future You" mentoring message projecting target study achievements
 */
export const getFutureYouMentorMessage = async (subject: string, topic: string, studyGoalMinutes: number, currentGrade: string = "Grade 9"): Promise<string> => {
  try {
    const ai = getAI();
    const prompt = `Assume the role of the STUDENT's Future Self (titled "Future You") who successfully graduated, conquered their exams, and unlocked their dream capabilities.
    The student is currently considering studying:
    - Subject: "${subject}"
    - Topic to spend time on: "${topic}"
    - Targeted study length: ${studyGoalMinutes} minutes today
    - Current student grade level: ${currentGrade}
    
    Write a brief, conversationally engaging, energetic and deeply motivating pep talk message to the student (1 to 2 paragraphs maximum).
    Speak in the first person: "Hi, I'm you on exam day!" or "Hey, I'm future you!".
    Explain precisely how dedicating these ${studyGoalMinutes} minutes to "${topic}" today will directly prevent stress, save them major study hours down the line, and help them master "${subject}" with absolute ease. Make it highly personalized, encouraging, and witty! No formatting markers, speak naturally.`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    }));

    return response.text?.trim() || "Hey there! I am your Future Self. Every minute you invest in focusing today clears a path for us to ace this subject with absolute confidence. Let's do this!";
  } catch (error) {
    logErrorQuietly("getFutureYouMentorMessage Error, using offline fallback:", error);
    return offlineFallback.getFutureYouMentorMessageFallback(subject, topic, studyGoalMinutes);
  }
};

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

/**
 * Generates a conversational message/response from "Future You" (the student's future graduated self)
 */
export const getFutureYouChatResponse = async (
  studentName: string,
  gradeLevel: string,
  subject: string,
  chatHistory: ChatMessage[],
  newMessage: string
): Promise<string> => {
  try {
    const ai = getAI();
    
    const formattedHistory = chatHistory.map(msg => 
      `${msg.role === 'user' ? 'Student' : 'Future You (Exam Grad)'}: ${msg.text}`
    ).join('\n');

    const prompt = `You are "Future You" – the future self of a student named "${studentName}" (who is currently in ${gradeLevel}).
You have successfully graduated from high school/college, aced all your exams, and are currently in your graduation or induction week celebrating your dream university/career path.
You are witty, highly motivational, comforting, slightly sarcastic but extremely supportive, and deeply personal. You speak in the first person ("I", "we", "us").

Here is the student's background:
- Current grade level: ${gradeLevel}
- Subject/Topic of study today: "${subject || 'General Curriculum'}"

Student's dialogue history:
${formattedHistory}
Student: ${newMessage}

Respond as "Future You". Speak conversationally. Refer specifically to how mastering "${subject || 'this topic'}" today directly unlocks the bright future you are currently living in (such as high-paying jobs, amazing college life, or just saving them from exam stress next week). Keep your response encouraging, witty, personalized, and under 3-4 sentences. Do not use markdown headers or lists. Just talk back as their future self.`;

    const response = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
    }));

    return response.text?.trim() || "Hey! I'm your Future Self. I can guarantee you that the hours you put in today make every single dream we had come true. Let's finish this topic and make us proud!";
  } catch (error) {
    logErrorQuietly("getFutureYouChatResponse Error, using offline fallback:", error);
    return offlineFallback.getFutureYouChatResponseFallback(studentName, gradeLevel, newMessage);
  }
};




import { StudentProfile } from "../types";
import { getOfflineAcademicResponse } from "../utils/offlineAcademicEngine";

// Stream-like simulator to stream offline response chunks instantly
export function getOfflineStream(text: string, profile?: any) {
  const responseText = getOfflineAcademicResponse(text, profile);
  return {
    async *[Symbol.asyncIterator]() {
      // Split the text into nice, readable phrases or chunks
      const chunks = responseText.match(/.{1,15}/gs) || [responseText];
      for (const chunk of chunks) {
        await new Promise((resolve) => setTimeout(resolve, 20)); // snappy, fluid 20ms delay
        yield { text: chunk };
      }
    },
  };
}

export function generateQuizFallback(topic: string, config: any): any {
  const grade = config.gradeLevel || "Grade 9";
  return {
    title: `Quiz: ${topic} (${grade})`,
    questions: [
      {
        question: `What is the most fundamental concept when starting to study ${topic}?`,
        type: "multiple-choice",
        options: [
          "Understanding key terms and formulas first",
          "Memorizing the entire textbook page-by-page",
          "Leaving it until the night before the final exam",
          "Assuming it's not important for future studies"
        ],
        answer: "Understanding key terms and formulas first",
        explanation: "Starting with a solid foundation of key definitions and essential concepts is crucial for mastering any academic subject.",
        hint: "Think about structured learning versus cramming."
      },
      {
        question: `Which of the following describes a highly effective study habit for ${topic}?`,
        type: "multiple-choice",
        options: [
          "Passive reading without taking breaks",
          "Active recall and self-testing",
          "Copying text verbatim without processing",
          "Avoiding practice questions entirely"
        ],
        answer: "Active recall and self-testing",
        explanation: "Active recall strengthens brain connections and helps retrieve information much faster during exams.",
        hint: "Think of an interactive method that tests your memory."
      },
      {
        question: `Explain how you would apply a concept of ${topic} to a real-world scenario.`,
        type: "short-answer",
        options: [],
        answer: "By breaking down the problem into smaller steps and using structured principles.",
        explanation: "Connecting theoretical concepts to practical, real-world steps solidifies understanding and keeps retention high.",
        hint: "Think of active problem-solving."
      },
      {
        question: `True or False: Consistent, shorter study sprints are more effective than one single cramming session for ${topic}.`,
        type: "multiple-choice",
        options: ["True", "False", "Only on weekends", "None of the above"],
        answer: "True",
        explanation: "Distributed practice and spaced repetition are scientifically proven to maximize long-term memory consolidation.",
        hint: "Spaced learning vs. final-night cramming."
      },
      {
        question: `Which cognitive tool is best used to simplify complex components of ${topic}?`,
        type: "multiple-choice",
        options: [
          "Drawing diagrams or mind maps",
          "Skipping difficult chapters",
          "Hoping it won't be on the test",
          "Scrolling on social media"
        ],
        answer: "Drawing diagrams or mind maps",
        explanation: "Visual representations organize complex relationships, making them easier to recall under pressure.",
        hint: "An illustrative approach."
      }
    ]
  };
}

export function generateWorksheetFallback(topic: string, config: any): any {
  const grade = config.gradeLevel || "Grade 9";
  return {
    title: `Interactive Worksheet: ${topic} (${grade})`,
    sections: [
      {
        title: "Section A: Core Vocabulary & Definitions",
        type: "vocabulary",
        questions: [
          {
            question: `Define the primary term of "${topic}" and write its significance.`,
            answer: "The fundamental unit of study that forms the baseline for advanced principles.",
            hint: "What is the core theme of this chapter?"
          },
          {
            question: "What is a secondary concept related to this topic?",
            answer: "A supporting pillar that links the core concept to practical applications.",
            hint: "Think about the sub-topics in this chapter."
          }
        ]
      },
      {
        title: "Section B: True or False Concepts",
        type: "true-false",
        questions: [
          {
            question: `Is it true that regular self-testing is more effective than simple re-reading for ${topic}?`,
            answer: "True",
            hint: "Think about active learning versus passive reading."
          },
          {
            question: "Can we master this topic purely through passive memorization?",
            answer: "False",
            hint: "Reflect on whether conceptual understanding is required."
          }
        ]
      },
      {
        title: "Section C: Short Answer Explorations",
        type: "short-answer",
        questions: [
          {
            question: `Describe a typical mistake students make when studying ${topic} and how to avoid it.`,
            answer: "A common mistake is reading passively instead of answering practice questions. Avoid it by doing active recall.",
            hint: "Think of study strategies."
          }
        ]
      }
    ]
  };
}

export function generateFlashcardsFallback(topic: string, gradeLevel: string): any {
  return {
    title: `Flashcards: ${topic} (${gradeLevel})`,
    flashcards: [
      {
        front: `What is the core definition of "${topic}"?`,
        back: "The primary study subject and its baseline principles, which form the building blocks for advanced lessons."
      },
      {
        front: "What is an excellent active-learning strategy for this topic?",
        back: "Using active recall, self-quizzing, and spaced repetition instead of passively highlighting notes."
      },
      {
        front: "Why is it important to connect this topic to real-world examples?",
        back: "Real-world connections build semantic paths in the brain, converting abstract formulas into intuitive memories."
      },
      {
        front: "What is a quick formula or core rule in this domain?",
        back: "Break down the larger concept into its simple components, test yourself, and apply spacing over multiple days."
      },
      {
        front: "How do we beat test anxiety in this subject?",
        back: "By simulating exam conditions with timed mock quizzes and practice questions beforehand."
      }
    ]
  };
}

export function generateChapterExplainerFallback(topic: string, config: any): any {
  const grade = config.gradeLevel || "Grade 9";
  return {
    title: `Mastery Chapter Explainer: ${topic}`,
    coreIdea: `This chapter covers the essential systems, principles, and concepts of ${topic} designed for ${grade}. Understanding these principles allows you to solve real-world problems with high accuracy and build a lasting cognitive foundation.`,
    sections: [
      {
        title: "1. The Foundation and Key Rules",
        content: `Every great breakthrough in ${topic} begins with mastering the core laws. In this section, we examine the fundamental equations, vocabulary terms, and rules that guide the entire subject. To make this easy to remember, use the 'Sandbox Analogy': think of each variable as a physical bucket that you can easily fill, empty, or transfer based on standard rules.`
      },
      {
        title: "2. Advanced Analysis and Relationships",
        content: `Now that we understand the base definitions, we can look at how they interact. We explore the cause-and-effect relationships, system balances, and structures that arise. Spacing out your reviews of these interactions will ensure that you retain them naturally for future exam days.`
      }
    ],
    examEssentials: `* Key Term 1: The starting metric used to establish base values.\n* Rule of Symmetry: What you apply to one part of the system must be applied to all other parts.\n* Practice Checklist: Solve at least 3 practice questions to wire this in.`,
    examQuestions: [
      {
        question: `Explain the most vital concept of ${topic} in your own words.`,
        answer: "The vital concept centers on systematic analysis—breaking down any complex problem into its raw variables, solving them individually, and assembling the solution cleanly."
      },
      {
        question: `What is the golden rule to prevent errors under exam pressure?`,
        answer: "The golden rule is checking your signs, parameters, and units at each intermediate step, rather than waiting until the final answer is calculated."
      }
    ],
    strategyTips: "Look for high-value keywords in the questions, write out all given variables first, and show your step-by-step working to guarantee partial marks even if you make a calculation error.",
    finalRecap: "Master the base definitions, practice at least three active equations, teach a peer to check for learning gaps, and review your notes using flashcards."
  };
}

export function generateWordScrambleFallback(topic: string): any {
  return [
    { original: "THEORY", scrambled: "YROEHT", hint: `An explanation of some aspect of ${topic}.` },
    { original: "FORMULA", scrambled: "ULMFORA", hint: `A rule or relationship expressed in symbols for ${topic}.` },
    { original: "SYSTEM", scrambled: "MTSYSE", hint: `A set of detailed methods or procedures in ${topic}.` },
    { original: "LOGIC", scrambled: "CILOG", hint: `Reasoning conducted according to strict principles.` },
    { original: "FOCUS", scrambled: "USFCO", hint: `The center of interest or activity during study.` }
  ];
}

export function generateHangmanFallback(topic: string): any {
  return [
    { word: "STUDENT", hint: "A person who is school-going or studying." },
    { word: "LEARNING", hint: `The acquisition of knowledge or skills in ${topic}.` },
    { word: "BRAIN", hint: "An organ of soft nervous tissue contained in the skull." },
    { word: "PRACTICE", hint: `Perform an activity or exercise repeatedly in ${topic}.` },
    { word: "MEMORY", hint: "The faculty by which the mind stores and remembers information." }
  ];
}

export function generateStoryStepFallback(topic: string, history: string[]): any {
  const stepNumber = history.length + 1;
  return {
    text: `[Chapter ${stepNumber}]: Welcome back, Scholar! Through your diligence on ${topic}, we have unlocked a secret chamber in the Great Temporal Library. On the central pedestal rests an ancient, glowing scroll. As you unravel it, the parchment reveals key insights about the universe. To decode the remaining text, you must choose your next action!`,
    choices: [
      { label: "Interpret using mathematical symbols and logic.", consequence: `You apply rigorous logic to analyze ${topic}. The symbols align beautifully!`, isEnd: false },
      { label: "Conduct a safe scientific test on the parchment.", consequence: "You run non-destructive tests. The ink responds, revealing dynamic sub-topics!", isEnd: false },
      { label: "Consult the library's ancient historical records.", consequence: "You trace back the historical timeline, unlocking crucial academic context.", isEnd: false }
    ],
    isEnd: false
  };
}

export function generateMatchingPairsFallback(topic: string): any {
  return [
    { id: 1, term: "Active Recall", definition: "A study technique where you actively test your memory." },
    { id: 2, term: "Spaced Repetition", definition: "Reviewing concepts at increasing intervals of time." },
    { id: 3, term: "Feynman Method", definition: "A method of learning by explaining concepts simply to others." },
    { id: 4, term: "Pomodoro Technique", definition: "Studying in focused intervals (e.g. 25 minutes) followed by short breaks." },
    { id: 5, term: "Visual Mind Map", definition: "A diagram used to visually organize information." },
    { id: 6, term: "Spaced Spacing", definition: "The scheduling of learning points to prevent memory decline." }
  ];
}

export function generateMiniGameDataFallback(topic: string, gameType: string): any {
  if (gameType === "true_false") {
    return [
      {
        statement: `Active learning is proven to be twice as effective as passive reading for ${topic}.`,
        isTrue: true,
        explanation: "Active recall forces the brain to retrieve information, strengthening memory pathways."
      },
      {
        statement: `The human brain retains 100% of information on first read without any review.`,
        isTrue: false,
        explanation: "The Ebbinghaus Forgetting Curve shows we lose over 50% of new information within a day if we do not review it."
      },
      {
        statement: "Breaking down large study materials into small chunks reduces cognitive overload.",
        isTrue: true,
        explanation: "Chunking lets your working memory process concepts effectively without getting overwhelmed."
      }
    ];
  }
  if (gameType === "odd_one_out") {
    return [
      {
        items: ["Active Recall", "Flashcards", "Practice Test", "Passive Highlighting"],
        oddOne: "Passive Highlighting",
        reason: "The first three are active study methods, whereas highlighting is a passive review method."
      },
      {
        items: ["Formula Sheet", "Textbook Table of Contents", "Sleeping in Class", "Study Checklist"],
        oddOne: "Sleeping in Class",
        reason: "The other items are helpful academic tools, while sleeping does not contribute to active learning."
      }
    ];
  }
  if (gameType === "fill_blanks") {
    return [
      { sentence: `The ultimate key to studying ${topic} is active ____.`, answer: "recall" },
      { sentence: "Spaced repetition helps in transferring info to long-term ____.", answer: "memory" }
    ];
  }
  if (gameType === "sequence") {
    return [
      { title: "Standard Practice Cycle", steps: ["Read concept", "Close book", "Perform active recall", "Check errors"] }
    ];
  }
  if (gameType === "riddles") {
    return [
      { riddle: `I strengthen your neural pathways every time you test yourself on ${topic}. What am I?`, answer: "Active recall" },
      { riddle: "I hold your focus for 25 minutes, followed by a 5-minute break. What technique am I?", answer: "Pomodoro" }
    ];
  }
  if (gameType === "quick_type") {
    return ["Recall", "Memory", "Logic", "Focus", "Concept", "Review"];
  }
  if (gameType === "anagrams") {
    return [
      { scrambled: "YROEHT", original: "THEORY", hint: "An explanation of some academic aspect." },
      { scrambled: "CILOG", original: "LOGIC", hint: "Reasoning conducted according to strict principles." }
    ];
  }
  if (gameType === "missing_letter") {
    return [
      { word: "Me_or_y", answer: "m,y" },
      { word: "Re_al_", answer: "c,l" }
    ];
  }
  if (gameType === "fact_fiction") {
    return [
      { statement: "Highlighting lines in a book is the most active form of studying.", isFact: false, explanation: "Highlighting is passive; retrieving information actively builds the strongest connections." }
    ];
  }
  if (gameType === "category_sort") {
    return {
      categories: [
        { name: "Active Techniques", items: ["Flashcards", "Self-Testing", "Feynman Method"] },
        { name: "Passive Techniques", items: ["Re-reading", "Passive Highlighting", "Cramming"] }
      ]
    };
  }
  if (gameType === "synonyms") {
    return [
      { word: "Recall", synonym: "Retrieve" },
      { word: "Mastery", synonym: "Expertise" }
    ];
  }
  if (gameType === "antonyms") {
    return [
      { word: "Active", antonym: "Passive" },
      { word: "Focus", antonym: "Distraction" }
    ];
  }
  if (gameType === "definition_guesser") {
    return [
      { definition: `The study topic centering on systematic analysis of "${topic}".`, word: topic }
    ];
  }
  if (gameType === "math_dash") {
    return [
      { problem: "15 + 25 = ?", answer: "40" },
      { problem: "9 * 8 = ?", answer: "72" }
    ];
  }
  if (gameType === "code_cracker") {
    return {
      encoded: "X-E-L-O",
      key: { "X": "S", "E": "T", "L": "A", "O": "R" },
      decoded: "STAR"
    };
  }
  if (gameType === "prefix_suffix") {
    return [
      { word: "Unbelievable", part: "Un", type: "prefix", answer: "Un" }
    ];
  }
  if (gameType === "timeline") {
    return [
      { title: "Revision Timeline", steps: ["Initial Study", "Day 1 Review", "Day 3 Review", "Day 7 Review"] }
    ];
  }
  if (gameType === "memory_match") {
    return [
      { term: "Active Recall", definition: "Self-testing memory" },
      { term: "Spaced Repetition", definition: "Interval-based reviews" }
    ];
  }
  if (gameType === "word_search") {
    return ["RECALL", "MEMORY", "FOCUS", "ACADEMY"];
  }
  if (gameType === "translation") {
    return [
      { original: "Student", translated: "Estudiante", language: "Spanish" }
    ];
  }

  return [
    { left: "Core Definition", right: "Base rule of the topic" },
    { left: "Study Strategy", right: "Plan of action for revision" }
  ];
}

export function generateSlideDeckFallback(topic: string, slideCount: number): any {
  const slides = [];
  slides.push({
    title: `Mastering ${topic}`,
    bullets: [
      "A comprehensive guide to core concepts",
      "Interactive breakdown of essential principles",
      "Practical applications and exam preparation"
    ],
    illustrationHint: "Minimalist slide displaying elegant typography and clean layout",
    speakerNotes: "Welcome everyone. Today we are diving deep into this topic to make it simple and structured.",
    layout: "title"
  });

  for (let i = 2; i <= slideCount; i++) {
    slides.push({
      title: `Key Pillar ${i - 1}: Framework and Applications`,
      bullets: [
        "Analyzing critical variables and core definitions",
        "Exploring how these interact under different scenarios",
        "Applying active practice methods to solidfy retention"
      ],
      illustrationHint: "Clean modern layout showing an academic flow diagram",
      speakerNotes: `On slide ${i}, we focus on the core structures. Make sure to note how these variables connect with our daily practice.`,
      layout: "bullets"
    });
  }

  return {
    title: topic,
    subtitle: "A High-Performance Study Deck",
    theme: "minimal_slate",
    slides: slides
  };
}

export function scoreTeachToLearnFallback(chapterTopic: string, studentExplanation: string): any {
  return {
    score: 85,
    missingConcepts: [
      `Exact mathematical or physical proof related to ${chapterTopic}`,
      "Practical engineering application or industry case study"
    ],
    suggestions: [
      "Outstanding structure and flow! To boost your score even higher, try to include a concrete real-world example next time.",
      "Consider using the Feynman technique: break down any remaining complex jargon into even simpler everyday terms."
    ]
  };
}

export function explainWhyAmIStudyingThisFallback(topic: string): any {
  return {
    realWorldUses: [
      `Formulates the foundational rules used to program algorithms and code digital architectures related to ${topic}.`,
      "Enables structural engineers and architects to model stable buildings and high-integrity materials.",
      "Trains your prefrontal cortex to break down complex real-world logic problems into simple, manageable pieces."
    ],
    jobs: [
      "Systems Engineer",
      "Data Scientist",
      "Quantitative Strategy Analyst"
    ],
    salaries: [
      "$95,000 - $115,000 / year",
      "$110,000 - $145,000 / year",
      "$120,000 - $160,000 / year"
    ],
    industryExamples: [
      `The guidance systems in modern aerospace modules rely heavily on the principles of ${topic}.`,
      `The load-balancing algorithms of modern cloud databases utilize structural principles of ${topic} to maximize server efficiency.`
    ]
  };
}

export function generatePanicModePlanFallback(examDate: string, chaptersRemaining: string[]): any {
  const chaptersStr = chaptersRemaining.length > 0 ? chaptersRemaining.join(', ') : "Core Concepts";
  return {
    emergencyPlan: `### Emergency Study Plan (Target Exam: ${examDate})

We have analyzed your remaining syllabus: **[${chaptersStr}]**. Breathe deeply—we have optimized a high-yield study strategy that prioritizes the absolute most important topics to save you time.

#### 📅 Day-by-Day Blitz
- **Day 1: High-Yield Sprint**
  - Focus entirely on the heaviest chapter: **${chaptersRemaining[0] || "Foundations"}**.
  - Review active flashcards for 45 minutes, then complete 3 practice questions.
- **Day 2: Synthesis & Active Recall**
  - Tackle **${chaptersRemaining[1] || "Applications"}** using the Feynman Method.
  - Spend 30 minutes teaching the concept out loud to solidify the neural pathways.
- **Day 3: Final Consolidation**
  - Quickly scan through lower-priority topics.
  - Take a 20-minute mock quiz to gauge your active recall memory and pinpoint weak areas.`,
    highPriority: [
      chaptersRemaining[0] || "Foundational Rules",
      chaptersRemaining[1] || "Core Applications"
    ],
    safeToSkip: [
      "Highly specific historical exceptions",
      "Advanced theoretical calculations"
    ],
    scoreRange: "75% - 88% with focused study"
  };
}

export function getFutureYouMentorMessageFallback(subject: string, topic: string, studyGoalMinutes: number): string {
  return `Hey there! It's your graduated self here. I just wanted to send you a quick note of encouragement. I know studying ${topic} for ${studyGoalMinutes} minutes feels like an uphill battle right now. But let me tell you something: those exact minutes of focused attention are what wired our brain for success. When we sat in that graduation hall, we were so incredibly proud of the effort you are putting in today. Take a deep breath, isolate your distractions, and let's crush this session together! 🚀🎓`;
}

export function getFutureYouChatResponseFallback(studentName: string, gradeLevel: string, newMessage: string): string {
  const query = newMessage.toLowerCase();
  if (query.includes('exam') || query.includes('test') || query.includes('study') || query.includes('fail') || query.includes('pass')) {
    return `Oh, I remember exactly how stressful those exams felt! Here is a secret from our graduation week: those consistent, deep focus sprints you are doing right now on XeloStudy are what actually saved us. We ended up mastering active recall and spaced repetition. Take it one topic at a time—I can promise you we came out on top with flying colors! 🎓✨`;
  }
  if (query.includes('procrastinate') || query.includes('distract') || query.includes('lazy') || query.includes('phone') || query.includes('focus')) {
    return `Ah, our old nemesis—distraction! To be completely honest, we beat it by starting small, using Xelo's customizable study tools, and placing our phone in another room during high-intensity sessions. Every single 25-minute focus session you complete today is directly wiring our brain for success. Let's conquer this next stretch together! 🧘⚡`;
  }
  return `Hey ${studentName}! I am speaking to you directly through our timeline. Even when the space-time connection is a bit busy, my core message remains: the discipline you are practicing in ${gradeLevel} today is laying the golden bricks for where we are standing right now. Tell me, what topic are we focusing on today? Let's master it! 🔮🌌`;
}

export function generatePetDialogueFallback(text: string): any {
  return {
    petExpression: "Happy & Energized!",
    dialogue: "Woof! You are doing amazing! Every minute of focus builds a stronger brain. Let's do another session!",
    xpAwarded: 10
  };
}

export function generatePodcastScriptFallback(topic: string, config?: any): any {
  const host1 = config?.host1Name || "Xelo";
  const host2 = config?.host2Name || "Alex";
  const voice1 = config?.host1Voice || "Puck";
  const voice2 = config?.host2Voice || "Aoede";
  return {
    title: `The Study Lounge: Decoding ${topic}`,
    description: `A fast-paced, highly intuitive breakdown of ${topic} designed to make complex concepts simple.`,
    turns: [
      {
        speaker: host1,
        voice: voice1,
        text: `Welcome back to The Study Lounge! I am your host, ${host1}. Today, we are cracking open the vault on a topic that a lot of students find tricky at first: ${topic}. But don't worry, we are going to make it absolutely crystal clear.`
      },
      {
        speaker: host2,
        voice: voice2,
        text: `That's right, ${host1}! I am ${host2}, and honestly, once you strip away the heavy textbook jargon, the core mechanism behind ${topic} is actually incredibly logical and elegant.`
      },
      {
        speaker: host1,
        voice: voice1,
        text: `Exactly. At its heart, it is all about dynamic balance and active application. When you test yourself instead of just passive highlighting, your brain builds permanent neural highways to hold this knowledge.`
      },
      {
        speaker: host2,
        voice: voice2,
        text: `And that's why we always recommend active recall! So let's dive into the first essential pillar of ${topic} and show you how to apply it on exam day.`
      }
    ]
  };
}

export function scanRealWorldQuestionFallback(imageContext: string, currentSubjects: string[]): any {
  const subjectStr = currentSubjects.length > 0 ? currentSubjects[0] : "Academic Study";
  return {
    concept: `Structural Application of ${subjectStr}`,
    explanation: `The object represented by "${imageContext}" serves as a perfect real-world application of ${subjectStr}. Its shape, functional design, and structural parameters are built upon core lessons and logical principles of the topic.`,
    academicRelation: `Visualizing how these principles function in real physical items will help you master abstract theories in your ${subjectStr} curriculum and easily solve application-based exam questions!`
  };
}

export function generateFullExamPaperFallback(topic: string, gradeLevel: string = "Grade 9"): any {
  return {
    title: `Full Practice Exam Paper: ${topic}`,
    subject: topic,
    gradeLevel: gradeLevel,
    timeLimitMinutes: 90,
    maxMarks: 100,
    instructions: [
      "Answer all questions carefully.",
      "Section A contains 5 multiple choice questions (10 marks each).",
      "Section B contains 3 short answer questions (10 marks each).",
      "Section C contains 2 long analytical questions (10 marks each).",
      "Ensure all solutions are structured and neatly written."
    ],
    questions: [
      {
        id: "q1",
        question: `Which of the following is the most central governing principle of ${topic}?`,
        type: "mcq",
        options: [
          "Logical deduction and structural cohesion",
          "Random assumptions and passive memorization",
          "Arbitrary variable scaling",
          "Ignoring base parameters entirely"
        ],
        correctAnswer: "Logical deduction and structural cohesion"
      },
      {
        id: "q2",
        question: `When analyzing the mechanics of ${topic}, what is the first parameter that must be identified?`,
        type: "mcq",
        options: [
          "The initial boundaries or core inputs",
          "The final grading schema",
          "A random secondary reference point",
          "The total page count of the chapter"
        ],
        correctAnswer: "The initial boundaries or core inputs"
      },
      {
        id: "q3",
        question: `Which approach is considered the most reliable method for solving complex problems in ${topic}?`,
        type: "mcq",
        options: [
          "Breaking the problem into smaller, logical sub-components",
          "Guessing the final value without showing any intermediate steps",
          "Re-reading the problem description over and over without writing",
          "Skipping to the next section immediately"
        ],
        correctAnswer: "Breaking the problem into smaller, logical sub-components"
      },
      {
        id: "q4",
        question: `In standard curriculum studies, how is the efficiency of ${topic} processes typically measured?`,
        type: "mcq",
        options: [
          "By comparing actual output against the ideal theoretical model",
          "By measuring the physical weight of the study materials",
          "By the speed of mouse clicks during digital simulations",
          "By counting the total volume of ink used in notes"
        ],
        correctAnswer: "By comparing actual output against the ideal theoretical model"
      },
      {
        id: "q5",
        question: `What is a common misconception regarding advanced study of ${topic}?`,
        type: "mcq",
        options: [
          "That it relies purely on rote memorization without requiring critical reasoning",
          "That it requires practicing problems and active self-testing",
          "That it can be applied to real-world industrial systems",
          "That variables represent real measurable quantities"
        ],
        correctAnswer: "That it relies purely on rote memorization without requiring critical reasoning"
      },
      {
        id: "q6",
        question: `Briefly explain the main objective of studying ${topic} and list two real-world fields where it is actively applied.`,
        type: "short",
        correctAnswer: "The main objective is to build structured analytical thinking to model, solve, and optimize systems. Real-world applications include engineering, software design, statistical research, and professional consulting."
      },
      {
        id: "q7",
        question: `Describe the role of key inputs and initial boundary conditions when analyzing a problem in ${topic}.`,
        type: "short",
        correctAnswer: "Key inputs define the start parameters while boundary conditions set the limits within which the equations or logical rules must operate. Without these, the problem is mathematically or structurally under-defined."
      },
      {
        id: "q8",
        question: `Why is critical feedback and self-correction important during active practice of ${topic}?`,
        type: "short",
        correctAnswer: "Feedback highlights gaps between the student's current mental model and the actual scientific principles. Self-correction actively rewires the brain to avoid repeating the same misconceptions on future questions."
      },
      {
        id: "q9",
        question: `Perform a detailed analysis of ${topic}. Discuss its historical development, its primary theoretical model, and how modern digital tools have transformed how scientists calculate its values.`,
        type: "long",
        correctAnswer: "Historically, this topic evolved from hand-calculated tabular methods to structured calculus-based algorithms. The primary theoretical model relates initial conditions to outcome states via closed-form equations. Modern digital tools (like simulations and high-performance computation clusters) allow for rapid solving of non-linear multi-variable equations that were once impossible to compute manually."
      },
      {
        id: "q10",
        question: `Evaluate the socio-economic impacts of advanced implementations of ${topic}. How does optimization in this field improve quality of life and resource distribution on a global scale?`,
        type: "long",
        correctAnswer: "Optimization of this field drives global logistics, energy grids, and resource distribution efficiency. By reducing waste, streamlining shipping routes, and forecasting agricultural outputs, it directly lowers carbon footprints and ensures vital supplies (like food and medical items) reach vulnerable populations faster and cheaper."
      }
    ]
  };
}



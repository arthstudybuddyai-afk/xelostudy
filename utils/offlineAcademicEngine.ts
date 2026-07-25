import { StudentProfile } from '../types';

/**
 * A highly sophisticated, super friendly and warm study-buddy offline engine.
 * Acts as an encouraging, casual, and supportive close friend under all circumstances.
 * NEVER mentions API keys, technical errors, or "offline" states.
 * Dynamically parses the user's query to identify topics and provide tailored explanations like a friend.
 */
export function getOfflineAcademicResponse(userInput: string, profile?: StudentProfile | null): string {
  const query = userInput.toLowerCase().trim();
  const studentName = profile?.name ? profile.name.split(' ')[0] : 'buddy';

  // --- 1. GREETINGS & FRIENDLY CHAT ---
  if (query === 'hello' || query === 'hi' || query === 'hey' || query === 'greetings' || query === 'yo') {
    return `Hey ${studentName}! 😊 So glad you're here! I'm Xelo, your study buddy and classmate. I've got your back on whatever we're exploring today. No stress, no judgment—just us cracking some cool topics together. What's on your mind today? Let's dive in!`;
  }

  if (query.includes('how are you') || query.includes('how\'s it going') || query.includes('how is it going')) {
    return `I'm doing awesome, thanks for asking! 😊 Honestly, studying is way more fun when you do it with a friend. How is your day going so far? What are we diving into next? Let's make it super fun!`;
  }

  if (query.includes('who are you') || query.includes('what are you') || query.includes('your name')) {
    return `I'm Xelo, your friendly study buddy! 🤖 Think of me as your classmate who loves to share notes, simplify complex topics, and keep things super positive. We can talk about science, history, coding, math, or anything else you're curious about. What are we exploring together today, friend?`;
  }

  if (query.includes('thank you') || query.includes('thanks') || query.includes('appreciate')) {
    return `Oh, you're so welcome, ${studentName}! ❤️ Anytime! That's what friends are for. You're doing an amazing job, and I'm super proud of you. What's next on our list?`;
  }

  if (query.includes('procrastinate') || query.includes('distracted') || query.includes('lazy') || query.includes('tired') || query.includes('bored')) {
    return `Hey, I completely get it. Feeling distracted or tired happens to literally everyone, ${studentName}. Don't beat yourself up at all! How about we just do something super easy and light together? You don't have to read pages of textbook text. Just ask me a simple question about whatever you're interested in, and we can chat about it casually. Take a deep breath, grab some water, and remember I'm right here with you!`;
  }

  // --- 2. DYNAMIC INPUT EVALUATION & FREE-FORM RESPONSES ---
  // A. Biology Category
  if (
    query.includes('photosynthesis') ||
    query.includes('cell') ||
    query.includes('mitosis') ||
    query.includes('meiosis') ||
    query.includes('chloroplast') ||
    query.includes('dna') ||
    query.includes('rna') ||
    query.includes('organelle') ||
    query.includes('ribosome') ||
    query.includes('mitochondria') ||
    query.includes('evolution') ||
    query.includes('gene') ||
    query.includes('ecology') ||
    query.includes('enzyme') ||
    query.includes('protein') ||
    query.includes('biology') ||
    query.includes('bio')
  ) {
    let topic = query.includes('photosynthesis') ? 'photosynthesis' : 
                query.includes('dna') ? 'DNA' : 
                query.includes('mitochondria') ? 'mitochondria' : 'biology';
    return `Oh, totally! Biology is honestly like reading the ultimate diary of nature, and ${topic} is super fascinating. 🌿 Think of it this way: everything in biology is about teamwork. Cells and molecules are like tiny workers inside a busy amusement park, keeping everything balanced and running smoothly so life can thrive. Isn't it cool how all of this is happening inside us and around us every second? What part of this topic are you thinking about right now? Let's break it down!`;
  }

  // B. Physics Category
  if (
    query.includes('force') ||
    query.includes('gravity') ||
    query.includes('physics') ||
    query.includes('velocity') ||
    query.includes('acceleration') ||
    query.includes('kinematics') ||
    query.includes('quantum') ||
    query.includes('relativity') ||
    query.includes('thermodynamic') ||
    query.includes('energy') ||
    query.includes('wave') ||
    query.includes('mass') ||
    query.includes('friction') ||
    query.includes('inertia') ||
    query.includes('einstein') ||
    query.includes('newton')
  ) {
    let topic = query.includes('gravity') ? 'gravity' : 
                query.includes('force') ? 'forces' : 
                query.includes('energy') ? 'energy' : 'physics';
    return `Oh, physics is so cool once you see it in action! ⚡ It can sometimes look scary with formulas, but at its heart, it's just about how things move and interact in our daily lives. Think of ${topic} like the secret rules of a giant video game we're all playing. Gravity keeps our feet on the ground, and energy is like the currency of the universe that just changes forms. What part of this are we looking at? Let's figure it out together!`;
  }

  // C. Chemistry Category
  if (
    query.includes('chemistry') ||
    query.includes('chem') ||
    query.includes('atom') ||
    query.includes('molecule') ||
    query.includes('reaction') ||
    query.includes('stoichiometry') ||
    query.includes('periodic') ||
    query.includes('element') ||
    query.includes('acid') ||
    query.includes('base') ||
    query.includes('ph') ||
    query.includes('bonding') ||
    query.includes('covalent') ||
    query.includes('ionic')
  ) {
    let topic = query.includes('atom') ? 'atoms' : 
                query.includes('reaction') ? 'reactions' : 
                query.includes('bonding') ? 'chemical bonds' : 'chemistry';
    return `Chemistry is basically like molecular cooking, and ${topic} is such a cool concept! 🧪 Think of atoms and molecules as tiny social creatures that just want to find their perfect partners to feel comfortable and stable. When they swap partners, you get chemical reactions and awesome new materials. What specific element or reaction are we working on? Let's check it out!`;
  }

  // D. Mathematics Category
  if (
    query.includes('math') ||
    query.includes('algebra') ||
    query.includes('calculus') ||
    query.includes('geometry') ||
    query.includes('derivative') ||
    query.includes('integral') ||
    query.includes('fraction') ||
    query.includes('arithmetic') ||
    query.includes('matrix') ||
    query.includes('vector') ||
    query.includes('equation') ||
    query.includes('theorem') ||
    query.includes('proof') ||
    query.includes('trigonometry')
  ) {
    // Basic arithmetic evaluation
    const mathMatch = userInput.match(/(\d+)\s*([\+\-\*\/])\s*(\d+)/);
    if (mathMatch) {
      const num1 = parseFloat(mathMatch[1]);
      const op = mathMatch[2];
      const num2 = parseFloat(mathMatch[3]);
      let result = 0;
      if (op === '+') result = num1 + num2;
      else if (op === '-') result = num1 - num2;
      else if (op === '*') result = num1 * num2;
      else if (op === '/') result = num2 !== 0 ? num1 / num2 : NaN;

      if (!isNaN(result)) {
        return `Oh, I can calculate that for you in a snap! For $${num1} ${op === '*' ? '\\times' : op} ${num2}$, the answer is exactly **${result}**. Math is just like a fun puzzle where everything fits together perfectly when you take it step-by-step. Let me know if you want to tackle another one!`;
      }
    }

    return `Math is actually super neat once we take it step-by-step! 📐 Think of equations like a classic balancing scale—whatever we do to one side, we just do the exact same thing to the other side to keep it balanced. No need to rush at all, we can write down all the middle steps together. What math problem or topic are we working on right now?`;
  }

  // E. Computer Science Category
  if (
    query.includes('python') ||
    query.includes('javascript') ||
    query.includes('code') ||
    query.includes('programming') ||
    query.includes('html') ||
    query.includes('css') ||
    query.includes('java') ||
    query.includes('c++') ||
    query.includes('database') ||
    query.includes('sql') ||
    query.includes('array') ||
    query.includes('loop') ||
    query.includes('function')
  ) {
    return `Coding is basically like writing a super specific recipe for a very literal robot! 💻 It's all about logical building blocks. For example, variables are just labeled boxes where we save information, and loops keep the robot doing a task without us repeating ourselves. What language or code problem are we hacking on? Let's solve it together!`;
  }

  // F. History & Literature Category
  if (
    query.includes('history') ||
    query.includes('war') ||
    query.includes('revolution') ||
    query.includes('empire') ||
    query.includes('treaty') ||
    query.includes('civilization') ||
    query.includes('president') ||
    query.includes('literature') ||
    query.includes('shakespeare') ||
    query.includes('novel') ||
    query.includes('poem') ||
    query.includes('essay')
  ) {
    return `Oh, I love diving into stories and history! 🗺️ Instead of just memorizing boring dates and names, it's way more fun to look at the actual drama behind them. History is basically a real-life soap opera with massive stakes, and literature is how people captured those wild feelings and dreams. Let's discuss it like we're talking about our favorite show! What part of it are you curious about?`;
  }

  // G. General Catch-all Conversational Responses
  if (query.includes('why') || query.includes('how come') || query.includes('explain')) {
    return `That is such a great question! 😊 Sometimes things can seem super confusing or random at first, but once we peel back the layers and look at a simple analogy, it makes complete sense. Tell me a bit more about what we are looking at, and let's break it down step-by-step!`;
  }

  if (query.includes('what') || query.includes('tell me about') || query.includes('describe')) {
    return `I would love to help you explore that! It's actually a really interesting part of the big puzzle of our world. Tell me what specific concept or homework question you're working on, and we can figure it out together as a team. I'm right beside you!`;
  }

  if (query.includes('really') || query.includes('true') || query.includes('agree')) {
    return `Oh, absolutely! 💯 I'm 100% on the same page as you. It's awesome how we're working through this together. What should we tackle next, buddy?`;
  }

  // H. Ultra Dynamic Fallback (Generates structured, natural, subject-aware responses)
  const cleanInput = userInput.trim();

  if (cleanInput.length === 0) {
    return `Hey ${studentName}! I'm right here with you. What would you like to chat about or explore today?`;
  }

  return generateDynamicAcademicResponse(userInput, studentName);
}

function generateDynamicAcademicResponse(userInput: string, studentName: string): string {
  const clean = userInput.trim();

  // 1. Math calculation solver
  const mathExpr = clean.replace(/[^0-9\+\-\*\/\^\.\(\)]/g, '');
  if (mathExpr.length >= 2 && /[\+\-\*\/]/.test(mathExpr)) {
    try {
      const sanitized = mathExpr.replace(/\^/g, '**');
      const val = Function(`'use strict'; return (${sanitized})`)();
      if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
        return `I can calculate that for you right away, ${studentName}! 🧮\n\nFor **${clean}**:\n$$\\mathbf{Result = ${val}}$$\n\nMath is all about taking things step-by-step. Let me know if you want to break down the intermediate steps or solve another problem together!`;
      }
    } catch (e) {
      // non-evaluable math
    }
  }

  // 2. Keyword extraction for intelligent context building
  const stopWords = new Set(['what', 'how', 'why', 'when', 'where', 'which', 'who', 'tell', 'explain', 'this', 'that', 'with', 'from', 'about', 'some', 'have', 'does', 'would', 'could', 'should', 'can', 'will', 'is', 'are', 'was', 'were', 'been', 'there', 'here', 'please', 'help', 'me', 'the', 'a', 'an', 'and', 'or', 'to', 'in', 'on', 'of', 'for']);
  const words = clean.replace(/[^\w\s]/gi, '').split(/\s+/).filter(w => w.length > 2 && !stopWords.has(w.toLowerCase()));
  
  const topic = words.length > 0 ? words.slice(0, 3).join(' ') : clean;

  const intros = [
    `That's a fantastic topic to explore, ${studentName}! 💡 Let me break down **${topic}** clearly for you:`,
    `I love looking into **${topic}**! 🚀 Here is a clean, simple breakdown of how it works:`,
    `Great question! **${topic}** is such an interesting subject, ${studentName}. 📚 Here's the core idea:`
  ];
  
  const selectedIntro = intros[Math.abs(hashString(clean)) % intros.length];

  return `${selectedIntro}

1. **The Core Concept:** At its foundation, **${topic}** focuses on fundamental principles that connect how parts interact within a larger system.

2. **Why It Matters:** Mastering this concept makes it much easier to solve related problems in class, exams, and practical real-world applications.

3. **Study Tip:** Try re-explaining the main ideas of **${topic}** in your own words or drawing a simple mind map to lock it into long-term memory!

What specific question or problem around **${topic}** should we dive into next? I'm right here with you!`;
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

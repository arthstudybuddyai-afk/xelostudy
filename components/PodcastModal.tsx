import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Mic, Play, Pause, Loader2, Sparkles, AlertCircle, FileText, 
  Check, Music, Download, ArrowRight, Volume2, HardDrive, 
  RefreshCw, Radio, User, VolumeX, CheckCircle, Headphones,
  ChevronRight, ArrowLeftRight, MessagesSquare, FileUp, Library,
  Sliders, Plus, PlayCircle, BookOpen, Clock, Activity, FileCheck
} from 'lucide-react';
import { generatePodcastScript, generateTTS } from '../services/geminiService';
import { pcmToWav } from '../utils/audioUtils';
import { MessageAttachment, StudentProfile, PodcastTurn, PodcastScript, PodcastChapter } from '../types';

interface PodcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile?: StudentProfile | null;
  currentTopic?: string;
}



const AVAILABLE_VOICES = [
  { id: 'Puck', name: 'Puck (Expressive Male)', gender: 'Male', desc: 'Energetic, charming & natural pace' },
  { id: 'Aoede', name: 'Aoede (Dramatic Female)', gender: 'Female', desc: 'Expressive, warm & highly engaging' },
  { id: 'Charon', name: 'Charon (Warm Authority)', gender: 'Male', desc: 'Calm, expert, wise lecturer baritone' },
  { id: 'Kore', name: 'Kore (Clear Professional)', gender: 'Female', desc: 'Crisp, articulate and analytical' },
  { id: 'Fenrir', name: 'Fenrir (Rich Deep)', gender: 'Male', desc: 'Grounded, elegant classic baritone' },
];

const PODCAST_STYLES = [
  { id: 'casual', name: 'Casual Talkshow', desc: 'Relaxed banter, lighter mood, quick jokes, easy-to-understand analogies and friendly flow.', badgeColor: 'bg-amber-100 text-amber-800 border-amber-200' },
  { id: 'deep_dive', name: 'Investigative Document', desc: 'Serious analysis, comprehensive exploration, definitions, and academic teaching frameworks.', badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'tech', name: 'Future Tech & Mechanics', desc: 'Fast-paced, vibrant, modern tone, spelling out practical mechanics and tech stacks.', badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  { id: 'debate', name: 'Socratic Critique', desc: 'Intellectual debate where one co-host probes with deep doubts or questions and the other resolves.', badgeColor: 'bg-purple-100 text-purple-800 border-purple-200' },
];

const PODCAST_VERSIONS = [
  { id: 'overview', name: 'Layman Highlight (Overview)', desc: 'High-level metaphors, visual illustrations, fast analogies and real-world summary.' },
  { id: 'deep', name: 'Scientific Deep Dive', desc: 'Heavily academic, complex formulas, core equations, historical timelines and expert analysis.' },
  { id: 'qa_prep', name: 'Student Exam Drill (Q&A)', desc: 'Interactive drill where hosts quiz common exam mistakes and practice core definitions.' },
  { id: 'news_bulletin', name: 'Breaking Edu Update', desc: 'Energy news bulletin style, compiling top 5 important headlines from the document.' },
];

const PODCAST_LENGTHS = [
  { id: 'short', name: 'Quick Cast (~3 Mins)', desc: '8 to 12 quick bullet interactions', icon: '⚡' },
  { id: 'medium', name: 'Standard Cast (~10 Mins)', desc: '16 to 22 steady core conversations', icon: '📻' },
  { id: 'long', name: 'Extended Editorial (~20 Mins)', desc: '28 to 36 expanded theoretical discussions', icon: '🏛️' },
  { id: 'full_show', name: 'The Hour Masterclass Broadcast', desc: '4-act chapter playlist (40+ total turns seamlessly generated)', icon: '🪐' },
];

export default function PodcastModal({ isOpen, onClose, profile, currentTopic = '' }: PodcastModalProps) {
  // Input contents states
  const [sourceText, setSourceText] = useState('');
  const [attachedFile, setAttachedFile] = useState<MessageAttachment | null>(null);
  const [dragActive, setDragActive] = useState(false);
  
  // Custom configurations
  const [style, setStyle] = useState<'casual' | 'deep_dive' | 'tech' | 'debate'>('casual');
  const [version, setVersion] = useState<'overview' | 'deep' | 'qa_prep' | 'news_bulletin'>('overview');
  const [lengthMode, setLengthMode] = useState<'short' | 'medium' | 'long' | 'full_show'>('medium');
  const [hostsMode, setHostsMode] = useState<'solo' | 'duo'>('duo');
  
  // Host Profiles
  const [host1Name, setHost1Name] = useState('Alex');
  const [host1Voice, setHost1Voice] = useState('Puck');
  const [host2Name, setHost2Name] = useState('Dr. Maya');
  const [host2Voice, setHost2Voice] = useState('Aoede');

  // Multi-chapter tracker (used when lengthMode is 'full_show')
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);

  // General state machine
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedScript, setGeneratedScript] = useState<PodcastScript | null>(null);
  
  // TTS background processing engine
  const [audioCache, setAudioCache] = useState<Record<string, string>>({});
  const [synthesizingKey, setSynthesizingKey] = useState<string | null>(null);
  const [synthQueue, setSynthQueue] = useState<string[]>([]);
  
  // Audio Playback states
  const [currentPlayingIndex, setCurrentPlayingIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [voiceVol, setVoiceVol] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [diagnosticError, setDiagnosticError] = useState<{ index: number; key: string; message: string } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressTimerRef = useRef<any>(null);

  // Playback speed
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [speechVoices, setSpeechVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Load subject preset on open
  useEffect(() => {
    if (currentTopic && isOpen && !sourceText && !attachedFile) {
      setSourceText(`Hey hosts, let's learn all about "${currentTopic}." Break down its complex layers so it sticks perfectly!`);
    }
  }, [currentTopic, isOpen]);

  // Load available speech synthesis voices
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          setSpeechVoices(voices);
        }
      };
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  // Clean-up audio resources on unmount, close, or isOpen change
  useEffect(() => {
    if (!isOpen) {
      stopPlayback();
    }
    return () => {
      stopPlayback();
    };
  }, [isOpen]);

  // Auto-play when the audio chunk for the current index becomes available in the cache
  useEffect(() => {
    if (isPlaying && currentPlayingIndex !== null) {
      const key = getTurnKey(currentPlayingIndex);
      const base64 = audioCache[key];
      if (base64 && !audioRef.current) {
        playLoadedTurn(currentPlayingIndex);
      }
    }
  }, [audioCache, isPlaying, currentPlayingIndex]);

  // Sync volume constraints
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : voiceVol;
    }
  }, [voiceVol, isMuted]);

  // Drag Support
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setErrorMsg(null);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      await processUploadedFile(files[0]);
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const files = e.target.files;
    if (files && files[0]) {
      await processUploadedFile(files[0]);
    }
  };

  const processUploadedFile = async (file: File) => {
    const isPDF = file.type === 'application/pdf' || file.name.endsWith('.pdf');
    const isTXT = file.type === 'text/plain' || file.name.endsWith('.txt');

    if (!isPDF && !isTXT) {
      setErrorMsg('Invalid file format. Please upload a PDF (.pdf) or Plain Text (.txt) file.');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('File size limit exceeded. Upload a file smaller than 8MB.');
      return;
    }

    try {
      const reader = new FileReader();
      if (isTXT) {
        reader.onload = (e) => {
          const text = e.target?.result as string;
          setSourceText(prev => prev ? prev + "\n\n--- Shared Material Summary ---\n" + text : text);
          setAttachedFile({
            mimeType: 'text/plain',
            data: btoa(unescape(encodeURIComponent(text))),
            name: file.name
          });
        };
        reader.readAsText(file);
      } else {
        reader.onload = (e) => {
          const result = e.target?.result as string;
          const base64Data = result.split(',')[1];
          setAttachedFile({
            mimeType: 'application/pdf',
            data: base64Data,
            name: file.name
          });
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      setErrorMsg('Error loading selected draft attachment. Please retry.');
      console.error(err);
    }
  };

  // Triggers main LLM script write
  const handleGeneratePodcast = async () => {
    if (!sourceText.trim() && !attachedFile) {
      setErrorMsg('Provide text instructions or drop a PDF study artifact first.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setGeneratedScript(null);
    setAudioCache({});
    setCurrentPlayingIndex(null);
    setIsPlaying(false);
    setActiveChapterIdx(0);
    stopPlayback();

    try {
      const result = await generatePodcastScript(sourceText, {
        style,
        version,
        lengthMode,
        hostsMode,
        host1Voice,
        host2Voice,
        host1Name,
        host2Name
      }, attachedFile || undefined);

      if (result) {
        setGeneratedScript(result);
        
        let initialQueue: string[] = [];
        if (result.chapters && result.chapters.length > 0) {
          // Pre-render turns in the first act (chapter 0)
          initialQueue = result.chapters[0].turns.map((_, idx) => `0_${idx}`);
        } else {
          // Single acts
          initialQueue = result.turns.map((_, idx) => `${idx}`);
        }
        setSynthQueue(initialQueue);
      } else {
        setErrorMsg('Failed to build podcast storyboard. Please refine your materials or select another option.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to compose studio script. Verify your connection settings.');
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper to resolve chosen voice for a podcast turn
  const getVoiceForTurn = (turn: PodcastTurn | null): string => {
    if (!turn) return host1Voice;
    const spk = (turn.speaker || '').toLowerCase().trim();
    const h1 = (host1Name || '').toLowerCase().trim();
    const h2 = (host2Name || '').toLowerCase().trim();

    if ((h2 && spk.includes(h2)) || spk.includes('host 2') || spk.includes('host2') || spk.includes('maya') || spk.includes('dr.')) {
      return host2Voice;
    }
    return host1Voice;
  };

  // Re-synthesize audio when host voice selections or names are modified
  useEffect(() => {
    if (generatedScript) {
      stopPlayback();
      setAudioCache({});
      let initialQueue: string[] = [];
      if (generatedScript.chapters && generatedScript.chapters.length > 0) {
        initialQueue = generatedScript.chapters[activeChapterIdx]?.turns?.map((_, idx) => `${activeChapterIdx}_${idx}`) || [];
      } else if (generatedScript.turns) {
        initialQueue = generatedScript.turns.map((_, idx) => `${idx}`);
      }
      setSynthQueue(initialQueue);
    }
  }, [host1Voice, host2Voice, host1Name, host2Name]);

  // Dynamic selector for active turn list
  const getTurns = (): PodcastTurn[] => {
    if (generatedScript?.chapters && generatedScript.chapters.length > 0) {
      return generatedScript.chapters[activeChapterIdx]?.turns || [];
    }
    return generatedScript?.turns || [];
  };

  const getTurnKey = (idx: number) => {
    if (generatedScript?.chapters && generatedScript.chapters.length > 0) {
      return `${activeChapterIdx}_${idx}`;
    }
    return `${idx}`;
  };

  // Process item queue for TTS background loading
  useEffect(() => {
    if (synthQueue.length > 0 && synthesizingKey === null) {
      const nextKey = synthQueue[0];
      setSynthQueue(prev => prev.slice(1));
      triggerTTSForTurn(nextKey);
    }
  }, [synthQueue, synthesizingKey]);

  const triggerTTSForTurn = async (key: string) => {
    if (!generatedScript || audioCache[key]) return;

    setSynthesizingKey(key);
    try {
      let turn: PodcastTurn | null = null;
      if (generatedScript.chapters && generatedScript.chapters.length > 0) {
        const [chIdxStr, turnIdxStr] = key.split('_');
        const chIdx = parseInt(chIdxStr, 10);
        const turnIdx = parseInt(turnIdxStr, 10);
        turn = generatedScript.chapters[chIdx]?.turns[turnIdx] || null;
      } else {
        const turnIdx = parseInt(key, 10);
        turn = generatedScript.turns[turnIdx] || null;
      }

      if (!turn) return;

      const mappedVoiceStr = getVoiceForTurn(turn);
      const base64Audio = await generateTTS(turn.text, mappedVoiceStr);
      if (base64Audio) {
        setAudioCache(prev => ({ ...prev, [key]: pcmToWav(base64Audio) }));
      } else {
        setAudioCache(prev => ({ ...prev, [key]: "SIMULATE_PLAYBACK" }));
      }
    } catch (err) {
      console.error(`Error loading synthetic speech key ${key}:`, err);
      setAudioCache(prev => ({ ...prev, [key]: "SIMULATE_PLAYBACK" }));
    } finally {
      setSynthesizingKey(null);
    }
  };

  // Playback Control Handlers
  const retrySynthesis = async (idx: number) => {
    const key = getTurnKey(idx);
    setDiagnosticError(null);
    
    // Clear cache for this specific turn
    setAudioCache(prev => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });

    // Run the TTS synthesis again manually
    setSynthesizingKey(key);
    try {
      let turn: PodcastTurn | null = null;
      if (generatedScript?.chapters && generatedScript.chapters.length > 0) {
        const [chIdxStr, turnIdxStr] = key.split('_');
        const chIdx = parseInt(chIdxStr, 10);
        const turnIdx = parseInt(turnIdxStr, 10);
        turn = generatedScript.chapters[chIdx]?.turns[turnIdx] || null;
      } else {
        const turnIdx = parseInt(key, 10);
        turn = generatedScript?.turns[turnIdx] || null;
      }

      if (!turn) return;

      const mappedVoiceStr = getVoiceForTurn(turn);
      const base64Audio = await generateTTS(turn.text, mappedVoiceStr);
      if (base64Audio) {
        const wavData = pcmToWav(base64Audio);
        setAudioCache(prev => ({ ...prev, [key]: wavData }));
        // Play it immediately once loaded
        setTimeout(() => {
          setIsPlaying(true);
          setCurrentPlayingIndex(idx);
          setPlaybackProgress(0);
          
          // Recreate audio object and play
          const audioSrc = constructAudioSrc(wavData);
          const audioObj = new Audio(audioSrc);
          audioObj.volume = isMuted ? 0 : voiceVol;
          audioRef.current = audioObj;
          
          audioObj.onerror = (e) => {
            console.error("Audio error after retry:", e);
            setDiagnosticError({
              index: idx,
              key,
              message: "Decoding failed again after retrying voice synthesis."
            });
            setIsPlaying(false);
          };

          audioObj.play().catch(e => {
            console.error("WAV playback error after retry:", e);
            setDiagnosticError({
              index: idx,
              key,
              message: e.name === "NotAllowedError" 
                ? "Browser blocked autoplay. Please click Play manually." 
                : (e.message || "Failed to initialize audio.")
            });
            setIsPlaying(false);
          });

          audioObj.onended = () => {
            if (idx + 1 < getTurns().length) {
              playTurn(idx + 1);
            } else {
              handlePlaybackFinished();
            }
          };

          progressTimerRef.current = setInterval(() => {
            if (audioObj) {
              const pct = (audioObj.currentTime / (audioObj.duration || 1)) * 100;
              setPlaybackProgress(pct);
            }
          }, 120);

        }, 150);
      } else {
        setAudioCache(prev => ({ ...prev, [key]: "SIMULATE_PLAYBACK" }));
      }
    } catch (err: any) {
      console.error(`Error retrying synthetic speech key ${key}:`, err);
      setDiagnosticError({
        index: idx,
        key,
        message: `Vocal synthesis retry failed: ${err.message || "Server error"}`
      });
    } finally {
      setSynthesizingKey(null);
    }
  };

  const switchToSimulation = (idx: number) => {
    const key = getTurnKey(idx);
    setDiagnosticError(null);
    setAudioCache(prev => ({ ...prev, [key]: "SIMULATE_PLAYBACK" }));
    setTimeout(() => {
      playTurn(idx);
    }, 50);
  };

  const constructAudioSrc = (dataStr: string) => {
    if (!dataStr) return '';
    if (dataStr.startsWith('data:')) return dataStr;

    try {
      const rawHead = window.atob(dataStr.slice(0, 32));
      if (rawHead.startsWith('ID3') || (rawHead.length > 2 && rawHead.charCodeAt(0) === 255 && (rawHead.charCodeAt(1) & 224) === 224)) {
        return `data:audio/mp3;base64,${dataStr}`;
      }
      if (rawHead.startsWith('OggS')) {
        return `data:audio/ogg;base64,${dataStr}`;
      }
    } catch (e) {
      // ignore
    }

    return `data:audio/wav;base64,${dataStr}`;
  };

  const playLoadedTurn = (idx: number) => {
    const turns = getTurns();
    if (idx < 0 || idx >= turns.length) return;

    const key = getTurnKey(idx);
    const base64 = audioCache[key];

    if (!base64) return;

    // Clear any previous audio/sim timers
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch (err) {
        console.error("Audio pause error:", err);
      }
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
    }

    if (base64 === "SIMULATE_PLAYBACK") {
      speakWithWebSpeech(turns[idx], idx, turns);
      return;
    }

    const audioSrc = constructAudioSrc(base64);
    const audioObj = new Audio(audioSrc);
    audioObj.volume = isMuted ? 0 : voiceVol;
    audioObj.playbackRate = playbackSpeed;
    audioRef.current = audioObj;

    // Add robust diagnostic error checks
    audioObj.onerror = (e) => {
      console.warn("WAV Audio error caught, falling back to Web Speech:", e);
      speakWithWebSpeech(turns[idx], idx, turns);
    };

    audioObj.play().catch(e => {
      console.warn("WAV playback catch block, falling back to Web Speech:", e);
      speakWithWebSpeech(turns[idx], idx, turns);
    });

    audioObj.onended = () => {
      if (idx + 1 < turns.length) {
        playTurn(idx + 1);
      } else {
        handlePlaybackFinished();
      }
    };

    progressTimerRef.current = setInterval(() => {
      if (audioObj) {
        const pct = (audioObj.currentTime / (audioObj.duration || 1)) * 100;
        setPlaybackProgress(pct);
      }
    }, 120);
  };

  const speakWithWebSpeech = (turn: PodcastTurn, idx: number, turns: PodcastTurn[]) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      simulateSpeechPlayback(turn.text, idx, turns);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const cleanText = turn.text.replace(/[\*\#\`\_]/g, '').replace(/\[.*?\]|\(.*?\)/g, '').trim();
      if (!cleanText) {
        if (idx + 1 < turns.length) playTurn(idx + 1);
        else handlePlaybackFinished();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);

      const targetVoiceId = getVoiceForTurn(turn);
      const isFemale = targetVoiceId === 'Aoede' || targetVoiceId === 'Kore';

      utterance.pitch = isFemale ? 1.05 : 0.95;
      utterance.rate = (isFemale ? 1.0 : 0.98) * playbackSpeed;
      utterance.volume = isMuted ? 0 : voiceVol;

      const availableVoices = speechVoices.length > 0 ? speechVoices : window.speechSynthesis.getVoices();
      if (availableVoices.length > 0) {
        const englishVoices = availableVoices.filter(v => v.lang.startsWith('en'));
        const pool = englishVoices.length > 0 ? englishVoices : availableVoices;

        // Filter out robotic legacy SAPI 'Desktop' voices if higher-quality voices exist
        const highQualityPool = pool.filter(v => 
          /natural|online|enhanced|premium|google|neural|siri|apple/i.test(v.name) &&
          !/desktop/i.test(v.name)
        );
        const searchPool = highQualityPool.length > 0 ? highQualityPool : pool.filter(v => !/desktop/i.test(v.name));
        const finalPool = searchPool.length > 0 ? searchPool : pool;

        if (isFemale) {
          const femaleVoice = finalPool.find(v => /female|aria|jenny|samantha|zira|victoria|fiona|google us english|karen|moira|serena|kore|aoede|siri|ava/i.test(v.name)) || finalPool[1] || finalPool[0];
          utterance.voice = femaleVoice;
        } else {
          const maleVoice = finalPool.find(v => /male|guy|christopher|alex|david|daniel|george|google uk english male|fred|oliver|rishi|puck|charon|fenrir/i.test(v.name)) || finalPool[0];
          utterance.voice = maleVoice;
        }
      }

      let progressTimer: any = null;

      utterance.onstart = () => {
        let elapsed = 0;
        const estimatedDuration = Math.max(1200, ((cleanText.split(/\s+/).length / 2.5) * 1000) / playbackSpeed);
        progressTimer = setInterval(() => {
          elapsed += 120;
          const pct = Math.min(98, (elapsed / estimatedDuration) * 100);
          setPlaybackProgress(pct);
        }, 120);
        progressTimerRef.current = progressTimer;
      };

      utterance.onend = () => {
        if (progressTimer) clearInterval(progressTimer);
        setPlaybackProgress(100);
        if (idx + 1 < turns.length) {
          playTurn(idx + 1);
        } else {
          handlePlaybackFinished();
        }
      };

      utterance.onerror = (e) => {
        if (progressTimer) clearInterval(progressTimer);
        console.warn("Speech synthesis error, falling back to timer:", e);
        simulateSpeechPlayback(turn.text, idx, turns);
      };

      (audioRef as any).current = {
        pause: () => {
          if (progressTimer) clearInterval(progressTimer);
          window.speechSynthesis.cancel();
        },
        play: () => Promise.resolve()
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis exception:", e);
      simulateSpeechPlayback(turn.text, idx, turns);
    }
  };

  const playTurn = (idx: number) => {
    const turns = getTurns();
    if (idx < 0 || idx >= turns.length) return;

    // Reset diagnostic errors for the new turn
    setDiagnosticError(null);

    const key = getTurnKey(idx);
    const base64 = audioCache[key];

    // Always update play state and active index
    setCurrentPlayingIndex(idx);
    setIsPlaying(true);
    setPlaybackProgress(0);

    if (!base64) {
      // Prioritize synthesis for this turn immediately
      // Stop currently playing audio while buffering
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch (e) {}
        audioRef.current = null;
      }
      setSynthQueue(prev => [key, ...prev.filter(q => q !== key)]);
      return;
    }

    playLoadedTurn(idx);
  };

  const handlePlaybackFinished = () => {
    const turns = getTurns();
    if (generatedScript?.chapters && activeChapterIdx + 1 < generatedScript.chapters.length) {
      const nextCh = activeChapterIdx + 1;
      setActiveChapterIdx(nextCh);
      
      const nextTurns = generatedScript.chapters[nextCh].turns || [];
      const keysToRender = nextTurns.map((_, i) => `${nextCh}_${i}`);
      setSynthQueue(prev => [...keysToRender, ...prev.filter(q => !keysToRender.includes(q))]);
      
      setTimeout(() => {
        playTurn(0);
      }, 400);
    } else {
      setIsPlaying(false);
      setCurrentPlayingIndex(null);
    }
  };

  const simulateSpeechPlayback = (text: string, idx: number, turns: PodcastTurn[]) => {
    const wordCount = text.split(/\s+/).length;
    const durationMs = Math.max(1500, wordCount * 300);
    
    const startTime = Date.now();
    const simTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setPlaybackProgress(pct);
      if (elapsed >= durationMs) {
        clearInterval(simTimer);
        if (idx + 1 < turns.length) {
          playTurn(idx + 1);
        } else {
          handlePlaybackFinished();
        }
      }
    }, 120);
    
    progressTimerRef.current = simTimer;
    
    const simAudioObj = {
      pause: () => clearInterval(simTimer),
      play: () => Promise.resolve()
    };
    (audioRef as any).current = simAudioObj;
  };

  const togglePlayPause = () => {
    const turns = getTurns();
    if (turns.length === 0) return;

    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch (e) {}
      }
    } else {
      setIsPlaying(true);
      const targetIdx = currentPlayingIndex !== null ? currentPlayingIndex : 0;
      playTurn(targetIdx);
    }
  };

  const stopPlayback = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch (e) {}
      audioRef.current = null;
    }
    if (progressTimerRef.current) {
       clearInterval(progressTimerRef.current);
    }
    setIsPlaying(false);
    setPlaybackProgress(0);
  };

  const skipForward = () => {
    const turns = getTurns();
    if (currentPlayingIndex === null) return;
    if (currentPlayingIndex + 1 < turns.length) {
      playTurn(currentPlayingIndex + 1);
    }
  };

  const skipBackward = () => {
    if (currentPlayingIndex === null) return;
    if (currentPlayingIndex - 1 >= 0) {
      playTurn(currentPlayingIndex - 1);
    } else {
      playTurn(0);
    }
  };

  const selectChapter = (chIndex: number) => {
    stopPlayback();
    setActiveChapterIdx(chIndex);
    setCurrentPlayingIndex(null);
    setPlaybackProgress(0);

    // Queue tts items dynamically
    if (generatedScript?.chapters) {
      const targetTurns = generatedScript.chapters[chIndex]?.turns || [];
      const keys = targetTurns.map((_, idx) => `${chIndex}_${idx}`);
      setSynthQueue(prev => [...keys, ...prev.filter(q => !keys.includes(q))]);
    }
  };

  // Compile entire episodic text breakdown download
  const downloadScriptText = () => {
    if (!generatedScript) return;
    let lines = [`=== ${generatedScript.title} ===`, generatedScript.description, '\n'];
    
    if (generatedScript.chapters && generatedScript.chapters.length > 0) {
      generatedScript.chapters.forEach((ch, idx) => {
        lines.push(`ACT ${idx + 1}: ${ch.title}`);
        lines.push(ch.description);
        lines.push('-'.repeat(30));
        ch.turns.forEach(t => lines.push(`[${t.speaker}] (${t.voice}): ${t.text}`));
        lines.push('\n');
      });
    } else {
      lines.push('--- Studio Conversation Script ---');
      generatedScript.turns.forEach(t => lines.push(`[${t.speaker}] (${t.voice}): ${t.text}`));
    }

    const element = document.createElement("a");
    const file = new Blob([lines.join('\n')], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${generatedScript.title.toLowerCase().replace(/\s+/g, '_')}_script.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div id="ai_podcast_modal_overlay" className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          id="ai_podcast_modal_container" 
          className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800"
        >
          {/* Header */}
          <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-pink-50/50 via-indigo-50/50 to-white">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-pink-600 flex items-center justify-center text-white shadow-md shadow-pink-200">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-black tracking-tight text-slate-950 flex items-center gap-2">
                  Podcast Studio <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">PRO CAST</span>
                </h2>
                <p className="text-xs text-slate-500">Synthesize textbooks and slides into premium podcasts in study channels</p>
              </div>
            </div>
            <button 
              onClick={() => { stopPlayback(); onClose(); }}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-grow overflow-y-auto p-4 sm:p-6 space-y-6">
            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>{errorMsg}</div>
              </div>
            )}

            {!generatedScript ? (
              // STEP 1: Setting up configurations, styles, versions
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left controls: Materials pasting and dragging */}
                <div className="lg:col-span-6 space-y-5">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
                      📋 Paste Course Notes or Topic Instructions
                    </label>
                    <textarea 
                      value={sourceText}
                      onChange={(e) => setSourceText(e.target.value)}
                      placeholder="Enter a customized complex theme or paste PDF textbook outlines here. Tell our AI actors where to focus their intellectual debate or exam tips..."
                      className="w-full h-44 sm:h-52 p-4 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500/20 focus:border-pink-500 outline-none transition-all resize-none bg-slate-50 font-sans"
                    />
                  </div>

                  {/* Drag and Drop Zone */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
                      📂 File Attachment (PDF, Document, Slides)
                    </label>
                    <div 
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed rounded-xl p-4 sm:p-5 text-center transition-all ${
                        dragActive ? 'border-pink-500 bg-pink-50/50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input 
                        type="file" 
                        id="podcast-file-upload-pro" 
                        accept=".pdf,.txt" 
                        onChange={handleFileInput} 
                        className="hidden" 
                      />
                      
                      {attachedFile ? (
                        <div className="flex items-center justify-center gap-3 bg-pink-50/40 hover:bg-pink-100/60 p-2 text-pink-900 border border-pink-200 rounded-xl transition-all">
                          <FileText className="w-5 h-5 text-pink-600 shrink-0" />
                          <div className="text-left">
                            <p className="text-xs font-bold truncate max-w-[190px]">{attachedFile.name}</p>
                            <p className="text-[10px] text-pink-500 font-medium">Study artifact locked in</p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setAttachedFile(null)}
                            className="ml-auto text-pink-400 hover:text-pink-800 p-1"
                          >
                            <X className="w-4 h-4 text-pink-600" />
                          </button>
                        </div>
                      ) : (
                        <label htmlFor="podcast-file-upload-pro" className="cursor-pointer space-y-2 block">
                          <FileUp className="w-8 h-8 text-pink-400 mx-auto" />
                          <div className="text-xs text-slate-700">
                            <span className="font-black text-pink-600">Choose a File</span> or drag & drop here
                          </div>
                          <div className="text-[10px] text-slate-400 font-medium">Textbook blocks, outline scripts up to 8MB</div>
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right controls: Style columns + Custom length modes */}
                <div className="lg:col-span-6 space-y-6">
                  
                  {/* Episode Version variants selection */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <Sliders className="w-4 h-4 text-indigo-500 animate-spin" />
                      <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
                        🎓 Educational Variant (Version Style)
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {PODCAST_VERSIONS.map(v => {
                        const isSel = version === v.id;
                        return (
                          <button
                            key={v.id}
                            onClick={() => setVersion(v.id as any)}
                            className={`p-3 border rounded-xl text-left transition-all ${
                              isSel ? 'border-indigo-600 bg-indigo-50/20 ring-1 ring-indigo-500/20' : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="text-xs font-bold text-slate-900 mb-0.5">{v.name}</div>
                            <div className="text-[10px] text-slate-500 leading-snug line-clamp-2">{v.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Length configuration selection */}
                  <div>
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <Clock className="w-4 h-4 text-emerald-500" />
                      <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">
                        ⚡ Airtime Duration Planner (Selection upto an hour)
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {PODCAST_LENGTHS.map(l => {
                        const isSel = lengthMode === l.id;
                        return (
                          <button
                            key={l.id}
                            onClick={() => setLengthMode(l.id as any)}
                            className={`p-3 border rounded-xl text-left transition-all ${
                              isSel ? 'border-primary border-pink-600 bg-pink-50/10 ring-1 ring-pink-500/20' : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-0.5">
                              <span className="text-xs font-extrabold text-slate-900">{l.name}</span>
                              <span className="text-xs">{l.icon}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-bold leading-normal">{l.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Hosting and voices control */}
                  <div className="p-4 bg-slate-50/80 border border-slate-100 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                        <User className="w-4 h-4 text-indigo-500" /> Host Settings
                      </h4>
                      <div className="flex gap-1 bg-white p-0.5 rounded-lg border border-slate-200 text-[10px] font-black">
                        <button 
                          onClick={() => setHostsMode('solo')}
                          className={`px-2 py-1 rounded-md transition-all ${hostsMode === 'solo' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
                        >
                          Solo Host
                        </button>
                        <button 
                          onClick={() => setHostsMode('duo')}
                          className={`px-2 py-1 rounded-md transition-all ${hostsMode === 'duo' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100'}`}
                        >
                          Co-Hosts (Duo)
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Host 1 config */}
                      <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5 shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-indigo-500">Host A</span>
                          <input 
                            type="text" 
                            value={host1Name} 
                            onChange={(e) => setHost1Name(e.target.value)}
                            className="w-20 text-[11px] font-bold border border-slate-200 px-1 py-0.5 rounded outline-none text-right"
                          />
                        </div>
                        <select 
                          value={host1Voice}
                          onChange={(e) => setHost1Voice(e.target.value)}
                          className="w-full text-xs p-1.5 bg-slate-50 border border-slate-200 rounded outline-none font-medium"
                        >
                          {AVAILABLE_VOICES.map(v => (
                            <option key={v.id} value={v.id}>{v.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Host 2 config */}
                      {hostsMode === 'duo' && (
                        <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-pink-500">Host B</span>
                            <input 
                              type="text" 
                              value={host2Name} 
                              onChange={(e) => setHost2Name(e.target.value)}
                              className="w-20 text-[11px] font-bold border border-slate-200 px-1 py-0.5 rounded outline-none text-right"
                            />
                          </div>
                          <select 
                            value={host2Voice}
                            onChange={(e) => setHost2Voice(e.target.value)}
                            className="w-full text-xs p-1.5 bg-slate-50 border border-slate-200 rounded outline-none font-medium"
                          >
                            {AVAILABLE_VOICES.map(v => (
                              <option key={v.id} value={v.id}>{v.name}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Vibe selection row */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Episode tone & dialogue style</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {PODCAST_STYLES.map(s => {
                          const isSel = style === s.id;
                          return (
                            <button
                              key={s.id}
                              onClick={() => setStyle(s.id as any)}
                              className={`p-2 border rounded-xl text-center text-[10px] font-extrabold transition-all truncate ${
                                isSel ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              {s.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            ) : (
              // STEP 2 & 3: Results Player Deck (Chapter playlist timeline)
              <div className="space-y-6 animate-fade-in">
                
                {/* Visual Album Cover / Billboard banner */}
                <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-pink-950 rounded-2xl p-5 sm:p-6 text-white flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none animate-spin-slow">
                    <Radio className="w-48 h-48 text-indigo-200" />
                  </div>

                  {/* Dynamic Studio graphic Art block */}
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-pink-600 border border-pink-400/30 flex-shrink-0 flex items-center justify-center text-white relative shadow-lg">
                    <Mic className="w-10 h-10 animate-bounce" />
                    <span className="absolute bottom-1 right-1 text-[8px] tracking-widest uppercase bg-indigo-900 text-white font-extrabold px-1.5 rounded">FM</span>
                  </div>

                  <div className="text-center md:text-left flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                      <span className="text-[10px] font-bold tracking-widest uppercase bg-gradient-to-r from-pink-500 to-indigo-600 text-white px-2.5 py-0.5 rounded-full">
                        📡 PRODUCER MODE: {version.replace('_', ' ').toUpperCase()} ({style.toUpperCase()})
                      </span>
                      {generatedScript.chapters && generatedScript.chapters.length > 0 && (
                        <span className="text-[10px] font-black uppercase bg-emerald-700/80 border border-emerald-500/35 text-emerald-100 px-2 py-0.5 rounded-full animate-pulse">
                          🏆 MULTI-PART CHAPTER SHOW (Up to 1 hour)
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg sm:text-2xl font-black tracking-tight">{generatedScript.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">{generatedScript.description}</p>
                    
                    {/* Hosts dynamic indicators */}
                    <div className="flex flex-wrap gap-2 justify-center md:justify-start pt-2">
                      <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-full text-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                        <span className="font-extrabold">{host1Name}</span> <span className="text-[10px] text-white/60">({host1Voice})</span>
                      </div>
                      {hostsMode === 'duo' && (
                        <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded-full text-xs">
                          <span className="w-2 h-2 rounded-full bg-pink-400 animate-ping"></span>
                          <span className="font-extrabold">{host2Name}</span> <span className="text-[10px] text-white/60">({host2Voice})</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Chapters Navigation Tabs (only visible in full show hours generation) */}
                {generatedScript.chapters && generatedScript.chapters.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black tracking-widest uppercase text-slate-500 flex items-center gap-2">
                      <Library className="w-4 h-4 text-pink-600 shrink-0" />
                      Chapters Checklist (Play through seamlessly)
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {generatedScript.chapters.map((ch, idx) => {
                        const isCurrentActive = activeChapterIdx === idx;
                        return (
                          <button
                            key={ch.id || idx}
                            onClick={() => selectChapter(idx)}
                            className={`p-3 text-left border rounded-xl transition-all flex flex-col justify-between ${
                              isCurrentActive 
                                ? 'border-pink-600 bg-pink-50/20 shadow-sm ring-1 ring-pink-500/20' 
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div>
                              <div className="text-[10px] font-black text-pink-600 uppercase tracking-wider mb-0.5">ACT {idx + 1}</div>
                              <div className="text-xs font-bold text-slate-900 truncate">{ch.title || `Segment ${idx + 1}`}</div>
                            </div>
                            <p className="text-[10px] text-slate-500 line-clamp-1 mt-1 font-medium">{ch.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Master Playback Deck block */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={skipBackward}
                      className="p-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-full shadow-sm hover:scale-105 transition-all"
                    >
                      <ChevronRight className="w-5 h-5 rotate-180" />
                    </button>
                    <button 
                      onClick={togglePlayPause}
                      className="w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-200 hover:scale-105 transition-all outline-none"
                    >
                      {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white ml-0.5" />}
                    </button>
                    <button 
                      onClick={skipForward}
                      className="p-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-full shadow-sm hover:scale-105 transition-all"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    
                    {currentPlayingIndex !== null && (
                      <div className="text-left shrink-0">
                        <p className="text-xs font-extrabold text-slate-950 flex items-center gap-1 animate-pulse">
                          <Radio className="w-3.5 h-3.5 text-pink-500" /> Podcast Airing...
                        </p>
                        <p className="text-[10px] text-slate-500 font-bold">
                          Statement {currentPlayingIndex + 1} of {getTurns().length} ({getTurns()[currentPlayingIndex].speaker})
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Segment Audio Progress Line */}
                  <div className="flex-1 w-full max-w-xs md:max-w-md mx-4">
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-pink-600 transition-all duration-150 rounded-full" 
                        style={{ width: `${playbackProgress}%` }}
                      />
                    </div>
                  </div>

                  {/* Volume adjustments + Speed Controls + scripts export */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Speed multiplier selector */}
                    <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-[10px] font-black">
                      {[0.75, 1, 1.25, 1.5, 2].map(speed => (
                        <button
                          key={speed}
                          onClick={() => {
                            setPlaybackSpeed(speed);
                            if (audioRef.current && (audioRef.current as any).playbackRate !== undefined) {
                              try { (audioRef.current as any).playbackRate = speed; } catch (e) {}
                            }
                          }}
                          className={`px-1.5 py-1 rounded transition-colors ${
                            playbackSpeed === speed ? 'bg-pink-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 border border-slate-200 bg-white px-3 py-1.5 rounded-full shadow-sm">
                      <button onClick={() => setIsMuted(!isMuted)} className="text-slate-500 hover:text-slate-800">
                        {isMuted || voiceVol === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                      <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.05"
                        value={voiceVol} 
                        onChange={(e) => { setVoiceVol(parseFloat(e.target.value)); setIsMuted(false); }}
                        className="w-16 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-pink-600"
                      />
                    </div>

                    <button 
                      onClick={downloadScriptText}
                      className="px-3 py-1.5 text-xs bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 font-black rounded-lg transition-all flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-pink-600" /> Save Script
                    </button>
                  </div>
                </div>

                {/* Diagnostics Error / Action Banner */}
                {diagnosticError && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-fade-in">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                          <span>Playback Diagnostics Warning</span>
                          <span className="bg-amber-100 text-amber-900 text-[9px] px-1.5 py-0.5 rounded-full font-extrabold font-mono">Turn {diagnosticError.index + 1}</span>
                        </div>
                        <p className="text-[11px] text-amber-700 leading-relaxed mt-1 font-medium">
                          {diagnosticError.message} If your system audio is lost or your browser is restricting autoplay, use the repair tools below to sync your timeline.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0 w-full sm:w-auto">
                      <button
                        onClick={() => retrySynthesis(diagnosticError.index)}
                        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center gap-1 shadow-sm transition-colors w-full sm:w-auto justify-center"
                        title="Re-synthesize this statement"
                      >
                        <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" /> Repair & Retry
                      </button>
                      <button
                        onClick={() => switchToSimulation(diagnosticError.index)}
                        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1 shadow-sm transition-colors w-full sm:w-auto justify-center"
                        title="Render reading subtitles with timer instead of audio"
                      >
                        <PlayCircle className="w-3.5 h-3.5" /> Use Simulation
                      </button>
                      <button
                        onClick={() => {
                          setDiagnosticError(null);
                          if (diagnosticError.index + 1 < getTurns().length) {
                            playTurn(diagnosticError.index + 1);
                          } else {
                            handlePlaybackFinished();
                          }
                        }}
                        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg flex items-center gap-1 transition-colors w-full sm:w-auto justify-center"
                        title="Skip this segment and continue show"
                      >
                        <ChevronRight className="w-3.5 h-3.5" /> Skip
                      </button>
                    </div>
                  </div>
                )}

                {/* Act / Chapter Dialogue Box List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center justify-between">
                    <span>📡 ACTIVE CHANNEL RECORDINGS : ACT {activeChapterIdx + 1}</span>
                    {synthesizingKey !== null && (
                      <span className="text-[10px] text-pink-600 flex items-center gap-1 animate-pulse">
                        <Loader2 className="w-3 h-3 animate-spin text-pink-600" /> Recording Host Voice track...
                      </span>
                    )}
                  </h4>

                  <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                    {getTurns().map((turn, idx) => {
                      const isSpeaker1 = turn.speaker === host1Name;
                      const turnKey = getTurnKey(idx);
                      const hasAudio = !!audioCache[turnKey];
                      const isTurnPlaying = currentPlayingIndex === idx;
                      const isSynthesizing = synthesizingKey === turnKey;
                      
                      return (
                        <div 
                          key={idx}
                          className={`p-3.5 border rounded-xl transition-all relative flex flex-col sm:flex-row items-start sm:items-center gap-3 ${
                            isTurnPlaying 
                              ? 'border-pink-500 bg-pink-50/30 ring-1 ring-pink-500/15' 
                              : isSpeaker1 
                                ? 'border-slate-200 bg-white shadow-xs' 
                                : 'border-indigo-100 bg-indigo-50/10'
                          }`}
                        >
                          {/* Left user detail */}
                          <div className="flex items-center gap-2 text-xs shrink-0 w-32">
                            <span className={`w-2 h-2 rounded-full ${isSpeaker1 ? 'bg-emerald-500' : 'bg-pink-500'}`} />
                            <div className="font-extrabold text-slate-900 truncate">{turn.speaker}</div>
                            <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-1 rounded shrink-0">{turn.voice}</span>
                          </div>

                          {/* Spoken script dialog bubble */}
                          <p className="text-xs sm:text-sm text-slate-700 flex-grow leading-relaxed font-medium">
                            {turn.text}
                          </p>

                          {/* Play individually state */}
                          <div className="flex items-center gap-2 ml-auto shrink-0 mt-2 sm:mt-0">
                            {isSynthesizing ? (
                              <div className="flex items-center gap-1 text-[10px] text-pink-600 font-bold bg-pink-100 px-2.5 py-1 rounded-full animate-pulse">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Recording...
                              </div>
                            ) : hasAudio ? (
                              <button 
                                onClick={() => playTurn(idx)}
                                className={`p-1.5 rounded-full shadow-sm border transition-all ${
                                  isTurnPlaying 
                                    ? 'bg-pink-600 border-pink-600 hover:bg-slate-900 text-white scale-105' 
                                    : 'bg-white hover:bg-slate-10 border-slate-200 text-pink-600'
                                }`}
                                title="Play voice dialogue turn"
                              >
                                {isTurnPlaying ? <Pause className="w-3.5 h-3.5 fill-white" /> : <Play className="w-3.5 h-3.5 fill-pink-600 text-pink-600" />}
                              </button>
                            ) : (
                              <button 
                                onClick={() => triggerTTSForTurn(turnKey)}
                                className="text-[10px] text-slate-600 hover:text-pink-600 border border-dashed border-slate-300 hover:border-pink-400 px-2.5 py-1 rounded bg-slate-50 font-bold transition-all flex items-center gap-1"
                                title="Generate vocal tone rendering manually"
                              >
                                <RefreshCw className="w-3 h-3 hover:rotate-180 transition-transform duration-500 text-slate-500" /> Synthesize
                              </button>
                            )}

                            {hasAudio && (
                              <a 
                                href={`data:audio/wav;base64,${audioCache[turnKey]}`}
                                download={`${generatedScript.title.toLowerCase().replace(/\s+/g, '_')}_turn_${idx + 1}.wav`}
                                className="p-1 text-slate-400 hover:text-slate-800 rounded transition-colors"
                                title="Download high quality voice turn WAV"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Re-configuration action footer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <button 
                    onClick={() => {
                      stopPlayback();
                      setGeneratedScript(null);
                    }}
                    className="px-4 py-2 text-xs font-black uppercase text-slate-500 hover:text-pink-600 transition-colors flex items-center gap-2"
                  >
                    <ArrowLeftRight className="w-4 h-4" /> RE-CONFIGURE ACTORS & SELECTION
                  </button>

                  <div className="text-[10px] text-slate-500 font-bold flex items-center gap-1.5">
                    <Headphones className="w-4 h-4 text-emerald-500" /> Studio Sound system: Google LLM Multimodal synthesized WAV output
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action triggers bottom bar */}
          {!generatedScript && (
            <div className="bg-slate-50/80 p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-[10px] sm:text-xs text-slate-500 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-500 animate-bounce" />
                Select a learning variant and length target to synthesize course cast conversations.
              </div>
              
              <button 
                onClick={handleGeneratePodcast}
                disabled={isGenerating || (!sourceText.trim() && !attachedFile)}
                className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-slate-950 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-xl font-extrabold text-xs sm:text-sm shadow-md shadow-indigo-100 uppercase tracking-wider transition-all flex items-center justify-center gap-2 outline-none"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    Assembling Studio Script...
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" />
                    Produce AI Podcast
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

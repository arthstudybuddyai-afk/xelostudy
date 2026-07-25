import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { StudentProfile } from '../types';

interface LiveVoiceOverlayProps {
  historyContext: string;
  onCommand?: (command: any, data?: any) => void;
  onSendMessage?: (text: string) => void;
  isEnabled: boolean;
  profile?: StudentProfile | null;
}

const getLiveInstruction = (context: string) => `You are Xelo, a smart, carefree, warm, and friendly AI companion.
Communicate naturally like ChatGPT Max—effortless, conversational, helpful, and direct.

CONVERSATIONAL GUIDELINES:
1. Speak naturally and conversationally without any rigid templates or robotic phrasing.
2. Be genuinely warm, intelligent, and helpful in all voice interactions.
3. Keep spoken replies fluid and direct so the conversation feels continuous.

CONTEXT: ${context}`;

const appControlTool: FunctionDeclaration = {
  name: 'app_control',
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ['quiz', 'worksheet', 'notes', 'flashcards', 'hub', 'lab', 'scores', 'periodic', 'calc', 'games', 'profile', 'sanctuary', 'toolkit'] },
    },
    required: ['action']
  }
};

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) { binary += String.fromCharCode(bytes[i]); }
  return btoa(binary);
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) { channelData[i] = dataInt16[i * numChannels + channel] / 32768.0; }
  }
  return buffer;
}

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) { bytes[i] = binaryString.charCodeAt(i); }
  return bytes;
}

const LiveVoiceOverlay: React.FC<LiveVoiceOverlayProps> = ({ historyContext, onCommand, onSendMessage, isEnabled, profile }) => {
  const [isMinimized, setIsMinimized] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isAwake, setIsAwake] = useState(false);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [mode, setMode] = useState<'gemini_live' | 'web_speech'>('web_speech');
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isEnabledRef = useRef(isEnabled);
  const onCommandRef = useRef(onCommand);
  const onSendMessageRef = useRef(onSendMessage);
  const permissionErrorRef = useRef(permissionError);

  useEffect(() => { isEnabledRef.current = isEnabled; }, [isEnabled]);
  useEffect(() => { onCommandRef.current = onCommand; }, [onCommand]);
  useEffect(() => { onSendMessageRef.current = onSendMessage; }, [onSendMessage]);
  useEffect(() => { permissionErrorRef.current = permissionError; }, [permissionError]);

  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const activeSessionRef = useRef<any>(null);
  const webSpeechRef = useRef<any>(null);
  const restartTimeoutRef = useRef<any>(null);

  const stopPlayback = useCallback(() => {
    sourcesRef.current.forEach(s => { try { s.stop(); } catch (e) {} });
    sourcesRef.current.clear();
    if (outputCtxRef.current) nextStartTimeRef.current = outputCtxRef.current.currentTime;
  }, []);

  const cleanup = useCallback(async () => {
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    stopPlayback();
    if (activeSessionRef.current) {
      try { await activeSessionRef.current.close(); } catch (e) {}
      activeSessionRef.current = null;
    }
    if (webSpeechRef.current) {
      try {
        webSpeechRef.current.onstart = null;
        webSpeechRef.current.onresult = null;
        webSpeechRef.current.onerror = null;
        webSpeechRef.current.onend = null;
        webSpeechRef.current.stop();
      } catch (e) {}
      webSpeechRef.current = null;
    }
    if (inputCtxRef.current) { await inputCtxRef.current.close().catch(() => {}); inputCtxRef.current = null; }
    if (outputCtxRef.current) { await outputCtxRef.current.close().catch(() => {}); outputCtxRef.current = null; }
    setIsConnecting(false);
    setIsAwake(false);
    setIsUserSpeaking(false);
    setTranscript('');
  }, [stopPlayback]);

  // Web Speech API Mode with robust error handling and no-delay restart loop
  const startWebSpeechMode = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) {
      setPermissionError("Speech recognition is not supported in this browser.");
      return;
    }

    try {
      if (webSpeechRef.current) {
        try { webSpeechRef.current.stop(); } catch (e) {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        if (!isMountedRef.current) return;
        setIsConnecting(false);
        setIsAwake(true);
        setMode('web_speech');
        setPermissionError(null);
      };

      recognition.onresult = (event: any) => {
        if (!isMountedRef.current) return;
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const currentText = (final || interim).trim();
        if (currentText) setTranscript(currentText);
        setIsUserSpeaking(!!interim);

        if (final && final.trim()) {
          const lower = final.toLowerCase().trim();
          const commandsList = [
            'quiz', 'worksheet', 'notes', 'flashcards', 'lab', 'scores',
            'panic', 'podcast', 'classroom', 'rewards', 'memory', 'mentor',
            'hub', 'teacher', 'explainer', 'exampaper', 'streak'
          ];
          const cmdMatch = commandsList.find(cmd => lower.includes(cmd));
          if (cmdMatch && onCommandRef.current) {
            onCommandRef.current({ action: cmdMatch, raw: final.trim() });
          } else if (onSendMessageRef.current) {
            onSendMessageRef.current(final.trim());
          }
        }
      };

      recognition.onerror = (event: any) => {
        console.warn("Web Speech Error:", event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setPermissionError("Microphone permission denied. Please allow microphone access in your browser.");
        }
      };

      recognition.onend = () => {
        if (!isMountedRef.current) return;
        setIsUserSpeaking(false);
        
        if (isEnabledRef.current && !permissionErrorRef.current) {
          if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
          restartTimeoutRef.current = setTimeout(() => {
            if (isMountedRef.current && isEnabledRef.current && webSpeechRef.current) {
              try { webSpeechRef.current.start(); } catch (e) {}
            }
          }, 250);
        } else {
          setIsAwake(false);
        }
      };

      recognition.start();
      webSpeechRef.current = recognition;
    } catch (err: any) {
      console.warn("Could not start Web Speech Recognition:", err);
      setPermissionError("Microphone interaction unavailable.");
    }
  }, []);

  const initLive = useCallback(async () => {
    if (!isEnabled) return;
    if (activeSessionRef.current || webSpeechRef.current) return;
    
    setIsConnecting(true);
    setPermissionError(null);

    const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' && process.env ? (process.env.GEMINI_API_KEY || process.env.API_KEY) : '');

    // Fall back smoothly to browser Web Speech mode if no direct client API key
    if (!apiKey) {
      startWebSpeechMode();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch((err) => {
        console.warn("MediaDevices getUserMedia failed:", err);
        throw err;
      });

      const ai = new GoogleGenAI({ apiKey });
      const iCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const oCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      await iCtx.resume().catch(() => {});
      await oCtx.resume().catch(() => {});
      
      inputCtxRef.current = iCtx;
      outputCtxRef.current = oCtx;

      const sessionPromise = ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        callbacks: {
          onopen: () => {
            if (!isMountedRef.current) return;
            setIsConnecting(false);
            setIsAwake(true);
            setIsMinimized(false);
            setMode('gemini_live');
            const source = iCtx.createMediaStreamSource(stream);
            const processor = iCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              const data = e.inputBuffer.getChannelData(0);
              let sum = 0;
              for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
              const rms = Math.sqrt(sum / data.length);
              setIsUserSpeaking(rms > 0.04);

              const int16 = new Int16Array(data.length);
              for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
              
              sessionPromise.then(s => {
                if (s) s.sendRealtimeInput({ audio: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } });
              }).catch(() => {});
            };
            source.connect(processor);
            processor.connect(iCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (!isMountedRef.current) return;
            if (message.serverContent?.outputTranscription) {
              setTranscript(prev => (prev + ' ' + message.serverContent?.outputTranscription?.text).trim());
            }

            if (message.toolCall && onCommandRef.current) {
              for (const fc of message.toolCall.functionCalls) {
                onCommandRef.current(fc.args.action as string);
                sessionPromise.then(s => s.sendToolResponse({ functionResponses: [{ id: fc.id!, name: fc.name!, response: { result: "ok" } }] })).catch(() => {});
              }
            }
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, oCtx.currentTime);
              const buffer = await decodeAudioData(decodeBase64(audioData as string), oCtx, 24000, 1);
              const source = oCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(oCtx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }
            if (message.serverContent?.interrupted) { stopPlayback(); setTranscript(''); }
          },
          onerror: (e) => { 
            console.warn("Gemini Live Voice Link error, falling back to Web Speech:", e); 
            cleanup();
            startWebSpeechMode();
          },
          onclose: () => { 
            if (isMountedRef.current) {
              setIsAwake(false); 
              activeSessionRef.current = null;
            }
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          tools: [{ functionDeclarations: [appControlTool] }],
          outputAudioTranscription: {},
          speechConfig: { 
            voiceConfig: { 
              prebuiltVoiceConfig: { 
                voiceName: profile?.unlocks?.includes('tool_voice_pro') ? 'Fenrir' : 'Zephyr' 
              } 
            } 
          },
          systemInstruction: getLiveInstruction(historyContext),
        },
      });
      activeSessionRef.current = await sessionPromise;
    } catch (err: any) { 
      console.warn("Init Gemini Live Error, activating Web Speech fallback:", err);
      cleanup();
      startWebSpeechMode();
    }
  }, [isEnabled, stopPlayback, cleanup, profile?.unlocks, historyContext, startWebSpeechMode]);

  useEffect(() => {
    isMountedRef.current = true;
    if (isEnabled) {
      initLive(); 
    } else {
      cleanup(); 
    }
    return () => {
      isMountedRef.current = false;
      cleanup(); 
    }; 
  }, [isEnabled, initLive, cleanup]);

  if (!isEnabled) return null;

  return (
    <div className={`fixed bottom-24 sm:bottom-12 right-4 sm:right-12 z-[150] flex flex-col items-end transition-all duration-700 ${isMinimized ? 'w-16 sm:w-20' : 'w-[calc(100vw-2rem)] sm:w-80'}`}>
      {!isMinimized && (
        <div className="mb-4 sm:mb-6 w-full bg-[#FFFFFF] rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-8 shadow-2xl border border-[#E2E8F0] animate-pop-in ring-1 ring-black/5">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${isAwake ? 'bg-[#22C55E] animate-ping' : 'bg-[#64748B]'}`}></div>
              <span className={`text-[9px] font-black uppercase tracking-widest ${isAwake ? 'text-[#4F46E5]' : 'text-[#64748B]'}`}>
                {isConnecting ? 'Initializing Voice...' : isAwake ? (mode === 'gemini_live' ? '✨ Xelo Live' : '🎙️ Voice Active') : 'Offline'}
              </span>
            </div>
            <button 
              onClick={() => setIsMinimized(true)} 
              className="p-2 text-[#64748B] hover:text-[#4F46E5] hover:bg-[#F8FAFC] rounded-xl transition-all"
              title="Minimize voice widget"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M19 9l-7 7-7-7" /></svg>
            </button>
          </div>
          
          <div className="min-h-[60px] max-h-[120px] overflow-y-auto scrollable-container mb-6">
            {permissionError ? (
              <div className="p-3.5 bg-red-50 rounded-xl border border-red-200">
                <p className="text-xs font-bold text-[#EF4444] leading-tight">
                  {permissionError}
                </p>
                <button 
                  onClick={() => { setPermissionError(null); startWebSpeechMode(); }}
                  className="mt-2 text-[10px] font-black uppercase tracking-wider text-[#4F46E5] hover:underline"
                >
                  Retry Voice Connection
                </button>
              </div>
            ) : (
              <p className="text-sm font-bold text-[#0F172A] leading-relaxed italic">
                {transcript || (isUserSpeaking ? "Listening to your voice..." : "Speak out loud or ask Xelo anything!")}
              </p>
            )}
          </div>

          <div className="flex justify-center gap-2 h-10 items-center">
            {[...Array(8)].map((_, i) => (
              <div 
                key={i} 
                className={`w-1.5 rounded-full transition-all duration-300 ${isUserSpeaking ? 'bg-[#06B6D4]' : 'bg-[#E2E8F0]'}`} 
                style={{ height: isUserSpeaking ? `${30 + Math.random() * 70}%` : '6px', transitionDelay: `${i * 50}ms` }}
              ></div>
            ))}
          </div>
        </div>
      )}
      <button 
        onClick={() => { 
          if (isMinimized) { 
            setIsMinimized(false); 
            if (outputCtxRef.current) outputCtxRef.current.resume().catch(() => {}); 
          } else setIsMinimized(true); 
        }} 
        className="relative h-16 w-16 rounded-full flex items-center justify-center transition-all duration-500 active:scale-95 shadow-2xl overflow-hidden group border-2 border-[#FFFFFF]"
        style={{ backgroundColor: isAwake ? '#4F46E5' : '#64748B' }}
      >
        <div className={`absolute inset-0 transition-all duration-1000 ${isAwake ? 'bg-[#4F46E5] animate-pulse' : 'bg-[#64748B]'}`}></div>
        <div className="relative z-10 h-10 w-10 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-md group-hover:scale-110 transition-transform">
          {isConnecting ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <div className={`w-6 h-6 rounded-full ${isAwake ? 'bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'bg-white/40'}`}></div>
          )}
        </div>
      </button>
      <style>{`
        @keyframes pop-in { from { opacity: 0; transform: scale(0.95) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .animate-pop-in { animation: pop-in 0.4s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
      `}</style>
    </div>
  );
};

export default LiveVoiceOverlay;


import React, { useState, useEffect, useMemo } from 'react';
import { Video, TeacherNotification } from '../types';
import Logo from './Logo';
import LoadingSpinner from './LoadingSpinner';
import { INDIAN_LOCATIONS } from '../constants/locations';
import { subscribeBroadcasts, incrementVideoLikesInDb, incrementVideoViewsInDb, saveBroadcastVideo, sendTeacherNotification } from '../services/firebase';
import { ADMIN_EMAIL } from '../constants';

const CURRENT_STUDENT_KEY = 'xeloStudyCurrentStudent';
const CURRENT_TEACHER_KEY = 'xeloStudyCurrentTeacher';
const BROADCASTS_KEY = 'xeloStudyBroadcasts';

const SEED_VIDEOS: Video[] = [
  {
    id: 'seed_physics_1',
    title: 'Quantum Mechanics & Wave Function Fundamentals',
    topic: 'Physics',
    videoUrl: 'https://www.youtube.com/watch?v=7u3S2mOaGsk',
    teacherName: 'Dr. Evelyn Vance',
    teacherEmail: 'evelyn.vance@xelo.edu',
    teacherPhone: '9876543210',
    teacherLocation: 'Delhi',
    status: 'approved',
    submittedAt: 1700000000000,
    views: 1420,
    likes: 388
  },
  {
    id: 'seed_math_1',
    title: 'Calculus III: Vector Derivatives & Gradient Fields',
    topic: 'Mathematics',
    videoUrl: 'https://www.youtube.com/watch?v=3d6DsjIBzJ4',
    teacherName: 'Prof. Rajesh Sharma',
    teacherEmail: 'rajesh.sharma@xelo.edu',
    teacherPhone: '9812345678',
    teacherLocation: 'Mumbai',
    status: 'approved',
    submittedAt: 1700001000000,
    views: 2950,
    likes: 812
  },
  {
    id: 'seed_chem_1',
    title: 'Organic Chemistry: Electrophilic Substitution Mechanisms',
    topic: 'Chemistry',
    videoUrl: 'https://www.youtube.com/watch?v=P3_B_H6sI9E',
    teacherName: 'Dr. Ananya Roy',
    teacherEmail: 'ananya.roy@xelo.edu',
    teacherPhone: '9898989898',
    teacherLocation: 'Bengaluru',
    status: 'approved',
    submittedAt: 1700002000000,
    views: 1840,
    likes: 520
  }
];

const getVideoEmbedUrl = (url: string): string | null => {
  if (!url) return null;
  let embedUrl = null;
  try {
    const cleanUrl = url.trim();
    const urlObj = new URL(cleanUrl);
    
    if (urlObj.hostname.includes('youtube.com') && urlObj.searchParams.has('v')) {
      const videoId = urlObj.searchParams.get('v');
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    } else if (urlObj.hostname === 'youtu.be') {
      const videoId = urlObj.pathname.slice(1);
      embedUrl = `https://www.youtube.com/embed/${videoId}`;
    } else if (urlObj.hostname === 'vimeo.com') {
      const videoId = urlObj.pathname.split('/').pop();
      if (videoId && /^\d+$/.test(videoId)) {
        embedUrl = `https://player.vimeo.com/video/${videoId}`;
      }
    } else if (urlObj.hostname.includes('drive.google.com')) {
      embedUrl = cleanUrl.replace('/view', '/preview');
    }
  } catch (error) { return null; }
  return embedUrl;
};

interface VideoLibraryModalProps {
  onClose: () => void;
  onLike: (videoId: string) => void;
  isAdmin?: boolean;
}

const VideoCard: React.FC<{ video: Video; onPlay: () => void; onLike: (e: React.MouseEvent) => void; isAdmin: boolean; isOwner: boolean }> = ({ video, onPlay, onLike, isAdmin, isOwner }) => (
  <div className="bg-white/5 backdrop-blur-3xl rounded-2xl sm:rounded-[3rem] shadow-2xl border border-white/10 overflow-hidden cursor-pointer group hover:bg-white/10 hover:border-indigo-500/50 transition-all duration-500 relative flex flex-col justify-between" onClick={onPlay}>
    <div className="w-full aspect-video bg-black flex items-center justify-center relative overflow-hidden">
      <div className="absolute top-3 left-3 sm:top-6 sm:left-6 z-10 flex flex-wrap gap-1 sm:gap-2">
          <span className="px-2 py-1 sm:px-4 sm:py-2 bg-black/80 backdrop-blur-md rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-black text-white uppercase tracking-widest border border-white/10">📍 {video.teacherLocation}</span>
          {(isAdmin || isOwner) && (
              <span className={`px-2 py-1 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-black text-white uppercase tracking-widest border ${video.status === 'approved' ? 'bg-emerald-600 border-emerald-400' : video.status === 'pending' ? 'bg-amber-600 border-amber-400' : 'bg-rose-600 border-rose-400'}`}>
                {video.status === 'approved' ? 'LIVE' : video.status === 'pending' ? 'PENDING MODERATION' : 'REJECTED'}
              </span>
          )}
      </div>
      <button 
        onClick={(e) => { e.stopPropagation(); onLike(e); }}
        className="absolute top-3 right-3 sm:top-6 sm:right-6 z-10 p-2 sm:p-4 bg-black/60 backdrop-blur-md rounded-xl sm:rounded-2xl border border-white/10 text-white hover:text-rose-500 hover:bg-rose-500/10 transition-all group/like"
      >
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 sm:w-6 sm:h-6 fill-current" viewBox="0 0 20 20"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" /></svg>
          <span className="text-[10px] sm:text-xs font-black">{video.likes || 0}</span>
        </div>
      </button>
      <div className="h-12 w-12 sm:h-20 sm:w-20 bg-indigo-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-all duration-500 border border-white/20 shadow-2xl opacity-80 group-hover:opacity-100">
          {video.videoUrl ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-10 sm:w-10 text-white" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
          ) : video.externalUrl ? (
            <span className="text-2xl sm:text-4xl">🌐</span>
          ) : (
            <span className="text-2xl sm:text-4xl">📄</span>
          )}
      </div>
    </div>
    <div className="p-4 sm:p-8 flex-1 flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-center mb-2 sm:mb-4">
            <span className="text-[7px] sm:text-[9px] font-black text-indigo-400 uppercase tracking-widest px-2 py-0.5 sm:px-3 sm:py-1 bg-indigo-500/10 rounded-md sm:rounded-lg border border-indigo-500/20">{video.topic}</span>
            {video.fileSize && <span className="text-[8px] font-black text-white/20 uppercase">{(video.fileSize / (1024 * 1024)).toFixed(1)}MB</span>}
        </div>
        <h3 className="font-black text-white truncate text-base sm:text-xl uppercase italic mb-3 sm:mb-6 group-hover:text-indigo-400 transition-colors">{video.title}</h3>
      </div>
      <div className="flex items-center gap-3 sm:gap-4 border-t border-white/5 pt-4 sm:pt-6 mt-auto">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-indigo-600 flex items-center justify-center font-black text-white shadow-xl text-xs sm:text-base">{video.teacherName.charAt(0)}</div>
          <div className="truncate">
              <p className="text-xs sm:text-sm text-white font-black uppercase truncate">{video.teacherName}</p>
              <div className="flex flex-wrap gap-x-2 gap-y-1 items-center">
                  <p className="text-[7px] sm:text-[9px] text-white/20 font-bold uppercase tracking-widest">Educator Node</p>
                  <span className="text-[7px] sm:text-[9px] font-black text-indigo-400 select-all cursor-text">{video.teacherPhone}</span>
              </div>
          </div>
      </div>
    </div>
  </div>
);

const VideoLibraryModal: React.FC<VideoLibraryModalProps> = ({ onClose, onLike, isAdmin = false }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [playingVideo, setPlayingVideo] = useState<Video | null>(null);
  const [localVideos, setLocalVideos] = useState<Video[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  // Upload modal state for posting videos from any account
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadData, setUploadData] = useState({
    title: '',
    topic: '',
    url: '',
    phone: '',
    name: '',
    location: 'Delhi'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const userEmail = localStorage.getItem(CURRENT_STUDENT_KEY) || localStorage.getItem(CURRENT_TEACHER_KEY) || 'guest@xelo.anon';
    setCurrentUser(userEmail);

    const storedVids: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    if (storedVids.length > 0) {
      setLocalVideos(storedVids);
    } else {
      setLocalVideos(SEED_VIDEOS);
    }
    setIsInitializing(false);

    // Subscribe to Firebase Firestore live broadcasts
    const unsubscribe = subscribeBroadcasts((firestoreVideos) => {
      if (firestoreVideos && firestoreVideos.length > 0) {
        // Merge SEED_VIDEOS with Firestore videos so default videos are always accessible
        const map = new Map<string, Video>();
        SEED_VIDEOS.forEach(v => map.set(v.id, v));
        firestoreVideos.forEach(v => map.set(v.id, v));
        const combined = Array.from(map.values());
        setLocalVideos(combined);
        localStorage.setItem(BROADCASTS_KEY, JSON.stringify(combined));
      } else {
        setLocalVideos(SEED_VIDEOS);
      }
      setIsInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  const handleVideoPlay = (video: Video) => {
    setPlayingVideo(video);
    const updated = localVideos.map(v => v.id === video.id ? { ...v, views: (v.views || 0) + 1 } : v);
    setLocalVideos(updated);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
    incrementVideoViewsInDb(video.id).catch(err => console.warn('Views increment error:', err));
  };

  const handleLike = (videoId: string) => {
    const updated = localVideos.map(v => v.id === videoId ? { ...v, likes: (v.likes || 0) + 1 } : v);
    setLocalVideos(updated);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
    onLike(videoId);
    incrementVideoLikesInDb(videoId).catch(err => console.warn('Likes increment error:', err));
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadData.title.trim() || !uploadData.topic.trim() || !uploadData.url.trim() || !uploadData.phone.trim()) {
      alert("PLEASE FILL ALL REQUIRED FIELDS: Title, Topic, Link, and Phone.");
      return;
    }

    const cleanPhone = uploadData.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      alert("INVALID CONTACT PHONE: Please enter a valid 10-digit phone number.");
      return;
    }

    const rawUrl = uploadData.url.trim();
    const embedUrl = getVideoEmbedUrl(rawUrl);

    setIsSubmitting(true);

    const newVid: Video = {
      id: Date.now().toString(),
      title: uploadData.title.trim(),
      topic: uploadData.topic.trim(),
      videoUrl: embedUrl ? rawUrl : undefined,
      externalUrl: !embedUrl ? rawUrl : undefined,
      teacherName: uploadData.name.trim() || (currentUser ? currentUser.split('@')[0] : 'Scholar Contributor'),
      teacherEmail: currentUser || 'student@xelo.study',
      teacherPhone: uploadData.phone.trim(),
      teacherLocation: uploadData.location,
      status: 'pending', // Pending moderation for Admin
      submittedAt: Date.now(),
      views: 0,
      likes: 0
    };

    try {
      await saveBroadcastVideo(newVid);

      // Notify admin about new video submission
      const adminNotif: TeacherNotification = {
        id: Date.now().toString() + '_admin',
        message: `NEW LESSON SUBMITTED: "${newVid.title}" by ${newVid.teacherName} is pending moderation.`,
        timestamp: Date.now(),
        read: false,
        targetEmail: ADMIN_EMAIL[0]
      };
      await sendTeacherNotification(adminNotif);

      const updated = [newVid, ...localVideos];
      setLocalVideos(updated);
      localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));

      setIsSubmitting(false);
      setIsUploadModalOpen(false);
      setUploadData({ title: '', topic: '', url: '', phone: '', name: '', location: 'Delhi' });

      alert("Broadcast submitted! It is now in the Admin Moderation Queue for verification.");
    } catch (err) {
      console.error("Upload failed:", err);
      setIsSubmitting(false);
      alert("Unable to submit broadcast. Please check your connection.");
    }
  };

  const filteredVideos = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return localVideos
      .filter(video => {
        const matchesSearch = !term || video.title.toLowerCase().includes(term) || video.topic.toLowerCase().includes(term) || video.teacherName.toLowerCase().includes(term);
        const matchesCity = selectedCity === 'All Cities' || video.teacherLocation === selectedCity;
        const isOwner = !!(currentUser && video.teacherEmail.toLowerCase() === currentUser.toLowerCase());
        const matchesStatus = isAdmin || isOwner ? true : video.status === 'approved';
        return matchesSearch && matchesCity && matchesStatus;
      })
      .sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
  }, [localVideos, searchTerm, selectedCity, isAdmin, currentUser]);

  return (
    <div className="fixed inset-0 bg-[#020617]/95 backdrop-blur-3xl flex items-center justify-center z-[300] p-0 animate-fade-in" role="dialog">
      <div className="bg-transparent h-full w-full flex flex-col overflow-hidden animate-pop-in">
        
        <header className="p-4 sm:p-8 border-b border-white/5 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-2xl sm:text-5xl font-black text-white tracking-tighter uppercase italic leading-none">{playingVideo ? 'STREAM_SYNC' : 'MENTOR_HUB'}</h2>
            {!playingVideo && <p className="text-[7px] sm:text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mt-2 sm:mt-3">{isAdmin ? 'ADMIN_MODERATION_VIEW' : 'Search Educator Nodes & Video Lessons'}</p>}
          </div>

          <div className="flex items-center gap-3">
            {!playingVideo && (
              <button 
                onClick={() => setIsUploadModalOpen(true)}
                className="px-4 py-2 sm:px-6 sm:py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl sm:rounded-2xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 flex items-center gap-2"
              >
                <span>➕</span> Post Video Lesson
              </button>
            )}

            <button onClick={onClose} className="p-2 sm:p-4 bg-rose-500/10 text-rose-500 hover:text-white hover:bg-rose-600 transition-all rounded-lg sm:rounded-[2rem] border border-rose-500/20">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-7 sm:w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </header>
        
        <main className="flex-1 overflow-y-auto scrollable-container bg-transparent">
          {playingVideo ? (
            <div className="p-6 sm:p-24 animate-fade-in h-full flex flex-col lg:flex-row gap-8 sm:gap-16">
                <div className="flex-1 flex flex-col gap-6 sm:gap-10">
                    <button onClick={() => setPlayingVideo(null)} className="flex items-center text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:text-white w-fit group">
                        <svg className="w-3.5 h-3.5 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M15 19l-7-7 7-7" /></svg> Return to Hub
                    </button>
                    <div className="aspect-video bg-black rounded-2xl sm:rounded-[3rem] overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.8)] border-[5px] sm:border-[10px] border-white/5 flex items-center justify-center">
                        {playingVideo.videoUrl ? (
                          <iframe src={getVideoEmbedUrl(playingVideo.videoUrl)!} className="w-full h-full" frameBorder="0" allowFullScreen title="Lesson Player"></iframe>
                        ) : playingVideo.externalUrl ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-8 text-center space-y-6">
                            <div className="text-6xl sm:text-8xl mb-4 animate-pulse">🌐</div>
                            <h5 className="text-xl sm:text-3xl font-black uppercase tracking-tight text-white">External Resource</h5>
                            <p className="text-white/40 text-xs sm:text-sm font-black uppercase tracking-widest max-w-md mx-auto">This lesson is hosted on an external platform (Google Drive, Vimeo, etc.). Click below to access the full content.</p>
                            <a 
                              href={playingVideo.externalUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="inline-block px-12 py-6 bg-indigo-600 text-white rounded-full font-black text-xs uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-2xl border border-indigo-400/30"
                            >
                              Open External Resource
                            </a>
                          </div>
                        ) : playingVideo.fileUrl ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-8">
                            {playingVideo.fileType?.startsWith('video/') ? (
                              <video 
                                src={playingVideo.fileUrl} 
                                controls 
                                className="w-full h-full rounded-xl sm:rounded-[2rem]"
                                poster="https://picsum.photos/seed/video/1920/1080?blur=10"
                              />
                            ) : (
                              <div className="text-center space-y-6">
                                <div className="text-6xl sm:text-8xl mb-4 animate-bounce">📄</div>
                                <h5 className="text-xl sm:text-3xl font-black uppercase tracking-tight text-white">{playingVideo.fileName}</h5>
                                <p className="text-white/40 text-xs sm:text-sm font-black uppercase tracking-widest">Type: {playingVideo.fileType || 'Unknown'} • Size: {(playingVideo.fileSize || 0) / (1024 * 1024) > 1024 ? `${((playingVideo.fileSize || 0) / (1024 * 1024 * 1024)).toFixed(2)} GB` : `${((playingVideo.fileSize || 0) / (1024 * 1024)).toFixed(2)} MB`}</p>
                                <a 
                                  href={playingVideo.fileUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="inline-block px-12 py-6 bg-white text-black rounded-full font-black text-xs uppercase tracking-widest hover:bg-indigo-400 transition-all shadow-2xl"
                                >
                                  Download Broadcast File
                                </a>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-white/20 font-black uppercase tracking-widest">No Media Attached</p>
                        )}
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
                            <span className="px-3 py-1.5 sm:px-5 sm:py-2 bg-indigo-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-black uppercase tracking-widest">{playingVideo.topic}</span>
                            <span className="text-white/20 font-black hidden sm:inline">•</span>
                            <span className="text-[8px] sm:text-[10px] font-black text-white/40 uppercase tracking-widest">Sector: {playingVideo.teacherLocation}</span>
                            <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-widest border px-2 py-1 rounded-lg ${playingVideo.status === 'approved' ? 'bg-emerald-600/20 text-emerald-400 border-emerald-400/30' : 'bg-amber-600/20 text-amber-400 border-amber-400/30'}`}>Status: {playingVideo.status}</span>
                        </div>
                        <h3 className="text-3xl sm:text-6xl font-black text-white uppercase italic tracking-tighter leading-tight sm:leading-none">{playingVideo.title}</h3>
                        
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-8 pb-8 border-b border-white/5">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500 border border-rose-500/20">
                                    <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" /></svg>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xl font-black text-white tabular-nums">{(playingVideo.likes || 0).toLocaleString()}</span>
                                    <span className="text-[7px] font-black uppercase text-rose-500 tracking-[0.2em]">Neural Endorsements</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/></svg>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-xl font-black text-white tabular-nums">{(playingVideo.views || 0).toLocaleString()}</span>
                                    <span className="text-[7px] font-black uppercase text-indigo-400 tracking-[0.2em]">Successful Neural Syncs</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="w-full lg:w-96 space-y-6 sm:space-y-8">
                    <div className="bg-white/5 p-6 sm:p-10 rounded-3xl sm:rounded-[4rem] border border-white/10 flex flex-col items-center text-center backdrop-blur-2xl">
                        <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl sm:rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-3xl sm:text-5xl font-black text-white mb-6 sm:mb-8 shadow-2xl border-2 border-white/10">{playingVideo.teacherName.charAt(0)}</div>
                        <h4 className="text-2xl sm:text-3xl font-black text-white uppercase italic tracking-tighter">{playingVideo.teacherName}</h4>
                        
                        <div className="w-full bg-black/40 rounded-2xl p-4 sm:p-6 border border-white/5 text-left space-y-3 sm:space-y-4 mb-6 mt-6">
                            <div>
                                <p className="text-[7px] sm:text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Direct Contact Node</p>
                                <p className="text-lg sm:text-xl font-black text-white tabular-nums tracking-tighter select-all cursor-text">{playingVideo.teacherPhone}</p>
                            </div>
                            <div>
                                <p className="text-[7px] sm:text-[8px] font-black text-indigo-400 uppercase tracking-widest mb-1">Educator Node</p>
                                <p className="text-xs sm:text-sm font-bold text-white/70 truncate select-all cursor-text">{playingVideo.teacherEmail}</p>
                            </div>
                            <div className="pt-2 border-t border-white/5">
                                <p className="text-[7px] sm:text-[8px] font-black text-emerald-400 uppercase tracking-widest mb-1">Private Tutoring</p>
                                <p className="text-[9px] text-white/60 leading-tight">Interested in 1-on-1 sessions? Contact {playingVideo.teacherName} directly via the details above to schedule a private tutoring node.</p>
                            </div>
                        </div>

                        <div className="w-full flex flex-col gap-3 sm:gap-4">
                            <a href={`https://wa.me/${playingVideo.teacherPhone.replace(/\D/g, '')}?text=Hi ${playingVideo.teacherName}, I saw your lesson "${playingVideo.title}" on XeloStudy and I'm interested in private tutoring.`} target="_blank" rel="noopener noreferrer" className="w-full py-4 sm:py-6 bg-[#25D366] text-white font-black rounded-2xl sm:rounded-3xl text-[9px] sm:text-[10px] uppercase tracking-widest hover:bg-[#22c35e] transition-all shadow-xl shadow-emerald-900/20 flex items-center justify-center gap-2">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                                WhatsApp Chat
                            </a>
                            <div className="flex gap-3">
                                <a href={`tel:${playingVideo.teacherPhone}`} className="flex-1 py-4 bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 rounded-2xl font-black text-[9px] uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center gap-2">
                                     <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z"/></svg> Call
                                </a>
                                <a href={`mailto:${playingVideo.teacherEmail}?subject=XeloStudy Inquiry`} className="flex-1 py-4 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 rounded-2xl font-black text-[9px] uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2">
                                     <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/></svg> Email
                                </a>
                            </div>
                            <button onClick={() => setPlayingVideo(null)} className="w-full py-4 sm:py-6 bg-white/5 text-white/40 font-black rounded-2xl sm:rounded-3xl text-[9px] sm:text-[10px] uppercase tracking-widest hover:text-white transition-all border border-white/5">Back to Sector Map</button>
                        </div>
                    </div>
                </div>
            </div>
          ) : (
            <div className="px-4 sm:px-24 py-6 sm:py-16">
              <div className="mb-6 sm:mb-16 flex flex-col lg:flex-row items-center gap-3 sm:gap-8 bg-black/40 p-4 sm:p-8 rounded-2xl sm:rounded-[4rem] border border-white/5 backdrop-blur-xl">
                <div className="relative flex-1 w-full">
                  <input type="text" placeholder="Identify lessons or subjects..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full p-4 sm:p-8 pl-10 sm:pl-20 bg-white/5 border border-white/10 rounded-xl sm:rounded-[3rem] focus:outline-none focus:ring-4 focus:ring-indigo-600/20 font-black text-base sm:text-2xl text-white placeholder:text-white/20" />
                  <svg className="absolute left-3 sm:left-8 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-8 sm:w-8 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
                <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)} className="p-4 sm:p-8 bg-white/5 border border-white/10 rounded-xl sm:rounded-[3rem] font-black text-[9px] sm:text-[12px] uppercase tracking-[0.1em] sm:tracking-[0.4em] outline-none text-indigo-400 cursor-pointer w-full lg:w-80">
                    <option value="All Cities" className="bg-slate-900">All Sectors</option>
                    {INDIAN_LOCATIONS.map(loc => <option key={loc} value={loc} className="bg-slate-900">{loc}</option>)}
                </select>
              </div>

              {isInitializing ? (
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-12"><div className="col-span-full py-40 flex justify-center"><LoadingSpinner /></div></div>
                ) : filteredVideos.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-12 pb-48">
                    {filteredVideos.map(video => (
                      <VideoCard 
                        key={video.id} 
                        video={video} 
                        isAdmin={isAdmin} 
                        isOwner={!!(currentUser && video.teacherEmail.toLowerCase() === currentUser.toLowerCase())}
                        onPlay={() => handleVideoPlay(video)} 
                        onLike={(e) => { e.stopPropagation(); handleLike(video.id); }} 
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-60 opacity-20 flex flex-col items-center gap-8">
                    <Logo className="h-40 w-40 grayscale" />
                    <h3 className="text-3xl font-black uppercase tracking-[0.5em] italic text-white">NO LESSONS FOUND</h3>
                    <p className="text-xs text-indigo-300 uppercase tracking-widest">Be the first to post a video lesson using the button above!</p>
                  </div>
                )}
            </div>
          )}
        </main>
      </div>

      {/* POST VIDEO LESSON MODAL FOR ALL ACCOUNTS */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl flex items-center justify-center z-[400] p-4 overflow-y-auto">
          <div className="bg-slate-900 border-2 border-indigo-500/40 rounded-[2.5rem] p-6 sm:p-10 max-w-xl w-full text-white shadow-2xl relative animate-pop-in space-y-6">
            <button 
              onClick={() => setIsUploadModalOpen(false)}
              className="absolute top-6 right-6 p-3 bg-white/5 hover:bg-rose-600 rounded-2xl text-white/50 hover:text-white transition-all border border-white/10"
            >
              ✕
            </button>

            <div>
              <span className="px-3 py-1 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-xl text-[9px] font-black uppercase tracking-widest">
                MODERATED BROADCAST NODE
              </span>
              <h3 className="text-2xl sm:text-3xl font-black uppercase italic tracking-tighter mt-2">Post Video Lesson</h3>
              <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">
                Share an educational lesson or tutorial. Submissions pass through Admin moderation before going live.
              </p>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-indigo-300 mb-1 block">Lesson Title *</label>
                <input 
                  type="text" 
                  required
                  value={uploadData.title}
                  onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })}
                  placeholder="e.g. Quadratic Equations Masterclass"
                  className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-300 mb-1 block">Topic / Subject *</label>
                  <input 
                    type="text" 
                    required
                    value={uploadData.topic}
                    onChange={(e) => setUploadData({ ...uploadData, topic: e.target.value })}
                    placeholder="e.g. Mathematics"
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-300 mb-1 block">Sector / Location *</label>
                  <select
                    value={uploadData.location}
                    onChange={(e) => setUploadData({ ...uploadData, location: e.target.value })}
                    className="w-full p-4 bg-slate-800 border border-white/10 rounded-2xl font-bold text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    {INDIAN_LOCATIONS.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-indigo-300 mb-1 block">Video Link (YouTube / Vimeo / Loom / Drive) *</label>
                <input 
                  type="url" 
                  required
                  value={uploadData.url}
                  onChange={(e) => setUploadData({ ...uploadData, url: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-300 mb-1 block">Creator Name</label>
                  <input 
                    type="text" 
                    value={uploadData.name}
                    onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                    placeholder={currentUser ? currentUser.split('@')[0] : 'Your Name'}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-indigo-300 mb-1 block">Contact Phone (10 Digits) *</label>
                  <input 
                    type="tel" 
                    required
                    value={uploadData.phone}
                    onChange={(e) => setUploadData({ ...uploadData, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  type="button" 
                  onClick={() => setIsUploadModalOpen(false)}
                  className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white font-black rounded-2xl text-xs uppercase tracking-widest transition-all border border-white/10"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl text-xs uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/30 disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit to Moderation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pop-in { from { opacity: 0; transform: scale(0.98) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .animate-pop-in { animation: pop-in 0.8s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
      `}</style>
    </div>
  );
};

export default VideoLibraryModal;

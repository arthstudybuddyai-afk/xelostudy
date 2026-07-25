import React, { useState, useEffect, useMemo } from 'react';
import { TeacherProfile, Video, Feedback, TeacherNotification } from '../types';
import { ADMIN_EMAIL } from '../constants';
import Logo from './Logo';
import LoadingSpinner from './LoadingSpinner';
import { INDIAN_LOCATIONS } from '../constants/locations';
import { validateUserInput } from '../services/geminiService';
import { 
  Zap, 
  Eye, 
  UserMinus, 
  Globe, 
  FileUp, 
  X, 
  CheckCircle, 
  XCircle, 
  Clock, 
  ShieldAlert, 
  Play, 
  Filter, 
  Sparkles, 
  Share2, 
  MessageSquare, 
  Phone, 
  MapPin, 
  Award, 
  Check, 
  Trash2,
  Tv
} from 'lucide-react';
import { 
  subscribeTeachers, 
  upsertTeacherProfile, 
  subscribeBroadcasts, 
  saveBroadcastVideo, 
  deleteBroadcastVideo, 
  updateBroadcastStatus, 
  subscribeNotifications, 
  sendTeacherNotification, 
  subscribeFeedback 
} from '../services/firebase';

const TEACHERS_KEY = 'xeloStudyTeachers';
const CURRENT_TEACHER_KEY = 'xeloStudyCurrentTeacher';
const BROADCASTS_KEY = 'xeloStudyBroadcasts';
const NOTIFICATIONS_KEY = 'xeloStudyTeacherNotifications';
const FEEDBACK_KEY = 'xeloStudyFeedback';

export const getVideoEmbedUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const cleanUrl = url.trim();
    if (cleanUrl.includes('<iframe')) {
      const srcMatch = cleanUrl.match(/src=["']([^"']+)["']/);
      return srcMatch ? srcMatch[1] : null;
    }

    const urlObj = new URL(cleanUrl);
    if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('www.youtube.com')) {
      if (urlObj.searchParams.has('v')) {
        return `https://www.youtube.com/embed/${urlObj.searchParams.get('v')}?autoplay=0&rel=0`;
      }
      if (urlObj.pathname.startsWith('/embed/')) return cleanUrl;
      if (urlObj.pathname.startsWith('/shorts/')) {
        const id = urlObj.pathname.split('/').pop();
        return `https://www.youtube.com/embed/${id}?autoplay=0&rel=0`;
      }
    } else if (urlObj.hostname === 'youtu.be') {
      const id = urlObj.pathname.slice(1);
      return `https://www.youtube.com/embed/${id}?autoplay=0&rel=0`;
    }
    if (urlObj.hostname.includes('vimeo.com')) {
      const vimeoId = urlObj.pathname.split('/').pop();
      return `https://player.vimeo.com/video/${vimeoId}`;
    }
    if (urlObj.hostname.includes('loom.com')) {
      const loomId = urlObj.pathname.split('/').pop();
      return `https://www.loom.com/embed/${loomId}`;
    }
    if (urlObj.hostname.includes('drive.google.com')) {
      return cleanUrl.replace('/view', '/preview');
    }
    return cleanUrl;
  } catch (e) {
    return url;
  }
};

interface TeacherPortalProps {
  onBackToRoleSelection: () => void;
  onSwitchToStudent: (email: string) => void;
  isAdmin?: boolean;
}

const TeacherPortal: React.FC<TeacherPortalProps> = ({ 
  onBackToRoleSelection, 
  onSwitchToStudent, 
  isAdmin = false 
}) => {
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'moderation' | 'alerts' | 'feedback' | 'profile'>('dashboard');
  const [moderationFilter, setModerationFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [teacherVideoFilter, setTeacherVideoFilter] = useState<'all' | 'approved' | 'pending' | 'rejected'>('all');
  
  const [videos, setVideos] = useState<Video[]>([]);
  const [notifications, setNotifications] = useState<TeacherNotification[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  
  const [isUploading, setIsUploading] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [uploadData, setUploadData] = useState({ title: '', topic: '', url: '', phone: '' });
  const [uploadType, setUploadType] = useState<'youtube' | 'external'>('youtube');
  const [isBusy, setIsBusy] = useState(false);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);
  
  const [previewingVideo, setPreviewingVideo] = useState<Video | null>(null);
  const [realTimeStats, setRealTimeStats] = useState({ views: 0, likes: 0, pending: 0, approved: 0 });

  // Auto detect if current email is in ADMIN_EMAIL
  const isUserAdmin = useMemo(() => {
    if (isAdmin) return true;
    if (!teacher?.email) return false;
    return ADMIN_EMAIL.map(e => e.toLowerCase()).includes(teacher.email.toLowerCase());
  }, [isAdmin, teacher]);

  // Initial setup and subscriptions
  useEffect(() => {
    const email = localStorage.getItem(CURRENT_TEACHER_KEY) || 'teacher@xelostudy.edu';

    // Local storage fallback setup
    const teachers = JSON.parse(localStorage.getItem(TEACHERS_KEY) || '[]');
    let current = teachers.find((t: TeacherProfile) => t.email.toLowerCase() === email.toLowerCase());
    if (!current) {
      current = {
        name: email.includes('@') ? email.split('@')[0] : 'Educator Node',
        email: email,
        phone: '9876543210',
        location: 'Remote',
        likes: 0
      };
      upsertTeacherProfile(current);
    }
    setTeacher(current);

    // Initial local cache reads
    const localVids = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    setVideos(localVids);

    const localNotifs = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    setNotifications(localNotifs);

    const localFeedback = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
    setFeedback(localFeedback);

    setIsDataLoaded(true);

    // Subscribe to Firebase Firestore real-time updates
    const unsubTeachers = subscribeTeachers((firestoreTeachers) => {
      const found = firestoreTeachers.find(t => t.email.toLowerCase() === email.toLowerCase());
      if (found) setTeacher(found);
    });

    const unsubBroadcasts = subscribeBroadcasts((firestoreVideos) => {
      setVideos(firestoreVideos);
    });

    const unsubNotifs = subscribeNotifications(email, true, (firestoreNotifs) => {
      setNotifications(firestoreNotifs);
    });

    const unsubFeedback = subscribeFeedback((firestoreFeedback) => {
      setFeedback(firestoreFeedback);
    });

    return () => {
      unsubTeachers();
      unsubBroadcasts();
      unsubNotifs();
      unsubFeedback();
    };
  }, []);

  // Filtered lists
  const teacherVideos = useMemo(() => {
    return videos.filter(v => v.teacherEmail.toLowerCase() === (teacher?.email || "").toLowerCase());
  }, [videos, teacher]);

  const filteredTeacherVideos = useMemo(() => {
    if (teacherVideoFilter === 'all') return teacherVideos;
    return teacherVideos.filter(v => v.status === teacherVideoFilter);
  }, [teacherVideos, teacherVideoFilter]);

  const pendingVideos = useMemo(() => {
    return videos.filter(v => v.status === 'pending');
  }, [videos]);

  const filteredModerationVideos = useMemo(() => {
    if (moderationFilter === 'all') return videos;
    return videos.filter(v => v.status === moderationFilter);
  }, [videos, moderationFilter]);

  useEffect(() => {
    const totalViews = teacherVideos.reduce((sum, v) => sum + (v.views || 0), 0);
    const totalLikes = teacherVideos.reduce((sum, v) => sum + (v.likes || 0), 0);
    const pendingCount = videos.filter(v => v.status === 'pending').length;
    const approvedCount = teacherVideos.filter(v => v.status === 'approved').length;
    setRealTimeStats({ views: totalViews, likes: totalLikes, pending: pendingCount, approved: approvedCount });
  }, [teacherVideos, videos]);

  const updateProfile = async (updates: Partial<TeacherProfile>) => {
    if (!teacher) return;
    
    if (updates.phone && updates.phone.replace(/\D/g, '').length < 10) {
      alert("PHONE INVALID: Contact phone number must contain at least 10 digits.");
      return;
    }

    setIsBusy(true);
    try {
      if (updates.name) {
        let isNameValid = true;
        try {
          isNameValid = await validateUserInput(updates.name, 'name');
        } catch (err) {
          console.warn('Name validation skipped:', err);
        }
        if (!isNameValid) {
          alert("NAME REJECTED: Profanity or invalid name detected.");
          setIsBusy(false);
          return;
        }
      }

      const sanitizedUpdates = { ...updates };
      if (sanitizedUpdates.phone) sanitizedUpdates.phone = sanitizedUpdates.phone.replace(/\D/g, '');

      const updatedTeacher = { ...teacher, ...sanitizedUpdates };
      await upsertTeacherProfile(updatedTeacher);
      setTeacher(updatedTeacher);
      alert("PROFILE SYNCED: Profile successfully saved to network.");
    } catch (error) {
      console.error("Profile update failed:", error);
      alert("Profile sync error. Changes saved locally.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!window.confirm("Are you sure you want to delete this broadcast?")) return;
    const updated = videos.filter(v => v.id !== videoId);
    setVideos(updated);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
    await deleteBroadcastVideo(videoId);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher) return;

    if (!uploadData.title.trim()) {
      alert("Please enter a lesson title.");
      return;
    }

    if (!uploadData.url.trim()) {
      alert("Please provide a valid video link (YouTube, Vimeo, Loom, or Drive).");
      return;
    }

    setIsBusy(true);
    setUploadSuccessMessage(null);

    try {
      let isTitleValid = true;
      let isTopicValid = true;
      try {
        isTitleValid = await validateUserInput(uploadData.title, 'title');
        isTopicValid = await validateUserInput(uploadData.topic, 'topic');
      } catch (err) {
        console.warn('Content validation skipped:', err);
      }
      
      if (!isTitleValid || !isTopicValid) {
        alert("BROADCAST REJECTED: Title or Topic contains invalid content.");
        setIsBusy(false);
        return;
      }

      const rawUrl = uploadData.url.trim();
      const processedEmbedUrl = getVideoEmbedUrl(rawUrl) || rawUrl;

      // Every video submission must go to 'pending' moderation queue first!
      const initialStatus = 'pending';

      const newVid: Video = {
        id: Date.now().toString(),
        teacherEmail: teacher.email,
        teacherName: teacher.name,
        teacherLocation: teacher.location || 'Remote',
        teacherPhone: (uploadData.phone || teacher.phone || '9876543210').replace(/\D/g, ''),
        videoUrl: processedEmbedUrl,
        externalUrl: rawUrl,
        title: uploadData.title.trim(),
        topic: uploadData.topic.trim() || 'General Science',
        likes: 0,
        views: 0,
        submittedAt: Date.now(),
        status: initialStatus
      };

      // Save to Firebase Firestore
      await saveBroadcastVideo(newVid);
      
      // Notify Admin & Teacher
      const adminNotif: TeacherNotification = {
        id: Date.now().toString() + '_admin',
        message: `NEW LESSON SUBMISSION: Prof. ${teacher.name} submitted "${newVid.title}" (${newVid.topic}) for moderation.`,
        timestamp: Date.now(),
        read: false,
        targetEmail: ADMIN_EMAIL[0]
      };
      await sendTeacherNotification(adminNotif);

      const teacherNotif: TeacherNotification = {
        id: Date.now().toString() + '_teacher',
        message: `SUBMITTED TO MODERATION: Your lesson "${newVid.title}" is queued in the Moderation Buffer for Admin review.`,
        timestamp: Date.now(),
        read: false,
        targetEmail: teacher.email
      };
      await sendTeacherNotification(teacherNotif);

      setIsUploading(false);
      setUploadData({ title: '', topic: '', url: '', phone: '' });

      alert("Broadcast submitted! It is now in the Admin Moderation Queue for verification.");
      setActiveTab('dashboard');
    } catch (error: any) {
      console.error("Upload failed:", error);
      alert("UPLOAD ERROR: Unable to save broadcast. Please check your connection.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSetStatus = async (id: string, newStatus: 'approved' | 'rejected') => {
    setIsBusy(true);
    try {
      await updateBroadcastStatus(id, newStatus);

      // Local state update immediately
      setVideos(prev => prev.map(v => v.id === id ? { ...v, status: newStatus } : v));

      const targetVideo = videos.find(v => v.id === id);
      if (targetVideo) {
        const statusNotif: TeacherNotification = {
          id: Date.now().toString() + '_mod_status',
          message: newStatus === 'approved'
            ? `VERIFIED & PUBLISHED: Your broadcast "${targetVideo.title}" was APPROVED by Admin Moderation and is now live!`
            : `REVISION REQUIRED: Your broadcast "${targetVideo.title}" was rejected during moderation review.`,
          timestamp: Date.now(),
          read: false,
          targetEmail: targetVideo.teacherEmail
        };
        await sendTeacherNotification(statusNotif);
      }

      if (previewingVideo?.id === id) {
        setPreviewingVideo(null);
      }
    } catch (err) {
      console.error("Status update error:", err);
      alert("Failed to update status on server.");
    } finally {
      setIsBusy(false);
    }
  };

  if (!isDataLoaded || !teacher) {
    return (
      <div className="h-screen bg-[#020617] flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#020617] text-white font-sans overflow-hidden">
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-[#050a1f]">
        
        {/* Top Command Bar */}
        <header className="h-20 sm:h-24 border-b border-indigo-500/10 bg-slate-950/80 backdrop-blur-2xl px-4 sm:px-10 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-3 sm:gap-6">
            <Logo className="w-8 h-8 sm:w-12 sm:h-12" isAnimating={true} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-2xl font-black italic uppercase tracking-tighter text-white">
                  Prof. {teacher.name}
                </h2>
                {isUserAdmin && (
                  <span className="bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
                    <Award className="w-3 h-3" /> Global Admin
                  </span>
                )}
              </div>
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400/80">
                EDUCATOR COMMAND CENTER • {teacher.location || 'Remote'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={() => onSwitchToStudent(teacher.email)} 
              className="px-3 sm:px-6 py-2 sm:py-3 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-[9px] sm:text-[11px] font-black uppercase tracking-widest transition-all border border-white/5 flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Scholar View</span>
            </button>

            <button 
              onClick={() => setIsUploading(true)} 
              className="px-4 sm:px-7 py-2.5 sm:py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] sm:text-[11px] uppercase tracking-widest shadow-xl shadow-indigo-900/40 transition-all border border-indigo-400/30 flex items-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>New Broadcast</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-10 scrollable-container">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {/* Primary Tab Navigation */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4 overflow-x-auto scrollable-container gap-3">
              <div className="flex items-center gap-2 sm:gap-3">
                <button 
                  onClick={() => setActiveTab('dashboard')} 
                  className={`px-5 py-2.5 rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
                    activeTab === 'dashboard' 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' 
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Tv className="w-4 h-4" />
                  <span>Dashboard</span>
                  {teacherVideos.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 bg-white/20 rounded-full text-[9px]">
                      {teacherVideos.length}
                    </span>
                  )}
                </button>

                <button 
                  onClick={() => setActiveTab('moderation')} 
                  className={`px-5 py-2.5 rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 relative ${
                    activeTab === 'moderation' 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' 
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Moderation Queue</span>
                  {pendingVideos.length > 0 ? (
                    <span className="px-2 py-0.5 bg-rose-500 text-white rounded-full text-[9px] font-black animate-pulse">
                      {pendingVideos.length}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full text-[9px]">
                      0
                    </span>
                  )}
                </button>

                <button 
                  onClick={() => setActiveTab('alerts')} 
                  className={`px-5 py-2.5 rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 relative ${
                    activeTab === 'alerts' 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' 
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Alerts</span>
                  {notifications.some(n => !n.read) && (
                    <span className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping"></span>
                  )}
                </button>

                <button 
                  onClick={() => setActiveTab('feedback')} 
                  className={`px-5 py-2.5 rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
                    activeTab === 'feedback' 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' 
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Feedback</span>
                  {feedback.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 bg-white/20 rounded-full text-[9px]">
                      {feedback.length}
                    </span>
                  )}
                </button>

                <button 
                  onClick={() => setActiveTab('profile')} 
                  className={`px-5 py-2.5 rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${
                    activeTab === 'profile' 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40' 
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Award className="w-4 h-4" />
                  <span>Profile</span>
                </button>
              </div>
            </div>

            {/* TAB 1: TEACHER DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-8 animate-fade-in">
                
                {/* Real-time KPI Stats Banner */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-slate-900/80 border border-white/10 p-6 rounded-3xl backdrop-blur-xl">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-400 mb-2">Total Broadcast Views</p>
                    <div className="flex items-baseline gap-2">
                      <h4 className="text-3xl sm:text-4xl font-black tabular-nums">{realTimeStats.views}</h4>
                      <span className="text-[10px] font-bold text-white/30 uppercase">Views</span>
                    </div>
                  </div>

                  <div className="bg-slate-900/80 border border-white/10 p-6 rounded-3xl backdrop-blur-xl">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-rose-400 mb-2">Student Endorsements</p>
                    <div className="flex items-baseline gap-2">
                      <h4 className="text-3xl sm:text-4xl font-black tabular-nums text-rose-400">{realTimeStats.likes}</h4>
                      <span className="text-[10px] font-bold text-white/30 uppercase">Likes</span>
                    </div>
                  </div>

                  <div className="bg-slate-900/80 border border-white/10 p-6 rounded-3xl backdrop-blur-xl">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-400 mb-2">Published Broadcasts</p>
                    <div className="flex items-baseline gap-2">
                      <h4 className="text-3xl sm:text-4xl font-black tabular-nums text-emerald-400">{realTimeStats.approved}</h4>
                      <span className="text-[10px] font-bold text-white/30 uppercase">Live</span>
                    </div>
                  </div>

                  <div className="bg-slate-900/80 border border-white/10 p-6 rounded-3xl backdrop-blur-xl">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-400 mb-2">Pending Moderation</p>
                    <div className="flex items-baseline gap-2">
                      <h4 className="text-3xl sm:text-4xl font-black tabular-nums text-amber-400">{realTimeStats.pending}</h4>
                      <span className="text-[10px] font-bold text-white/30 uppercase">Queue</span>
                    </div>
                  </div>
                </div>

                {/* Section Header with Video Filter */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-2xl sm:text-4xl font-black italic tracking-tighter uppercase">Broadcast Studio</h3>
                    <p className="text-white/40 font-bold text-xs uppercase tracking-widest mt-1">
                      Manage your educational video streams
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-white/40 flex items-center gap-1">
                      <Filter className="w-3 h-3" /> Filter:
                    </span>
                    {(['all', 'approved', 'pending', 'rejected'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setTeacherVideoFilter(f)}
                        className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                          teacherVideoFilter === f
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white/5 text-white/40 hover:text-white'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Video Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredTeacherVideos.length > 0 ? (
                    filteredTeacherVideos.map(video => (
                      <div 
                        key={video.id} 
                        className="bg-slate-900/90 rounded-3xl border border-white/10 overflow-hidden hover:border-indigo-500/50 transition-all flex flex-col group shadow-xl"
                      >
                        {/* Video Frame Preview */}
                        <div className="aspect-video bg-black relative overflow-hidden">
                          {video.videoUrl ? (
                            <iframe 
                              src={getVideoEmbedUrl(video.videoUrl || video.externalUrl || '') || ''} 
                              className="w-full h-full border-none"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              title={video.title}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-950 text-white/30 text-xs font-black uppercase">
                              No Media Stream
                            </div>
                          )}
                          <div className="absolute top-3 right-3 px-3 py-1 bg-black/80 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-widest text-indigo-300 border border-white/10">
                            {video.topic}
                          </div>
                        </div>

                        {/* Details */}
                        <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 ${
                                video.status === 'approved' 
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                                  : video.status === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse'
                              }`}>
                                {video.status === 'approved' && <CheckCircle className="w-3 h-3" />}
                                {video.status === 'rejected' && <XCircle className="w-3 h-3" />}
                                {video.status === 'pending' && <Clock className="w-3 h-3" />}
                                {video.status === 'approved' ? 'APPROVED & LIVE' : video.status === 'rejected' ? 'REVISION NEEDED' : 'PENDING MODERATION'}
                              </span>

                              <span className="text-[9px] font-bold text-white/30">
                                {new Date(video.submittedAt || Date.now()).toLocaleDateString()}
                              </span>
                            </div>

                            <h4 className="text-base font-black text-white leading-snug line-clamp-2">
                              {video.title}
                            </h4>
                          </div>

                          <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                            <div className="flex items-center gap-4 text-xs font-bold text-white/50">
                              <span className="flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5" /> {video.views || 0}
                              </span>
                              <span className="flex items-center gap-1 text-rose-400">
                                <Zap className="w-3.5 h-3.5 fill-current" /> {video.likes || 0}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setPreviewingVideo(video)}
                                className="p-2 bg-white/5 hover:bg-indigo-600 text-white rounded-xl transition-all"
                                title="Watch Broadcast"
                              >
                                <Play className="w-4 h-4 fill-current" />
                              </button>

                              <button 
                                onClick={() => handleDeleteVideo(video.id)}
                                className="p-2 bg-white/5 hover:bg-rose-600/30 text-white/40 hover:text-rose-400 rounded-xl transition-all"
                                title="Delete Broadcast"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full py-20 text-center bg-slate-900/40 rounded-3xl border border-white/5 border-dashed">
                      <div className="text-5xl mb-4 opacity-30">📡</div>
                      <h4 className="text-lg font-black uppercase italic tracking-tighter text-white/50">
                        No Broadcasts Found
                      </h4>
                      <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mt-2">
                        Click "New Broadcast" to upload your first lesson
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: MODERATION QUEUE (ARCHITECT BUFFER) */}
            {activeTab === 'moderation' && (
              <div className="space-y-8 animate-fade-in">
                
                {/* Header & Status Filter */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/90 border border-white/10 p-6 rounded-3xl">
                  <div>
                    <div className="flex items-center gap-3">
                      <ShieldAlert className="w-6 h-6 text-indigo-400" />
                      <h3 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter">
                        Architect Moderation Buffer
                      </h3>
                    </div>
                    <p className="text-white/40 font-bold text-xs uppercase tracking-widest mt-1">
                      Review, verify, and approve educator broadcasts for the global student library
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-white/40">Status:</span>
                    {(['pending', 'approved', 'rejected', 'all'] as const).map(st => (
                      <button
                        key={st}
                        onClick={() => setModerationFilter(st)}
                        className={`px-3.5 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                          moderationFilter === st
                            ? 'bg-indigo-600 text-white shadow-lg'
                            : 'bg-white/5 text-white/40 hover:text-white'
                        }`}
                      >
                        {st} ({videos.filter(v => st === 'all' ? true : v.status === st).length})
                      </button>
                    ))}
                  </div>
                </div>

                {/* Moderation List */}
                <div className="space-y-4">
                  {filteredModerationVideos.length > 0 ? (
                    filteredModerationVideos.map(v => (
                      <div 
                        key={v.id} 
                        className="bg-slate-900/90 p-6 rounded-3xl border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:border-indigo-500/40 transition-all shadow-xl"
                      >
                        <div className="flex items-start gap-4 sm:gap-6 flex-1 min-w-0">
                          {/* Video Thumbnail / Preview Button */}
                          <button 
                            onClick={() => setPreviewingVideo(v)}
                            className="w-28 sm:w-36 aspect-video bg-black rounded-2xl flex items-center justify-center group relative overflow-hidden border border-white/10 shrink-0 shadow-md"
                          >
                            <Play className="w-8 h-8 text-white/60 group-hover:text-indigo-400 group-hover:scale-110 transition-all fill-current" />
                            <div className="absolute inset-0 bg-indigo-600/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-[9px] font-black uppercase text-white tracking-widest">
                              Preview
                            </div>
                          </button>

                          {/* Info */}
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <span className={`text-[8px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                                v.status === 'approved' 
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                                  : v.status === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse'
                              }`}>
                                {v.status.toUpperCase()}
                              </span>
                              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                                {v.topic}
                              </span>
                              <span className="text-[10px] font-bold text-white/30">
                                {new Date(v.submittedAt || Date.now()).toLocaleString()}
                              </span>
                            </div>

                            <h4 className="font-black text-lg sm:text-xl text-white tracking-tight leading-snug">
                              {v.title}
                            </h4>

                            <div className="flex items-center gap-4 text-xs text-white/50 font-medium">
                              <span className="flex items-center gap-1 text-white/70 font-bold">
                                Educator: Prof. {v.teacherName}
                              </span>
                              <span>•</span>
                              <span>Email: {v.teacherEmail}</span>
                              {v.teacherPhone && (
                                <>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Phone className="w-3 h-3 text-indigo-400" /> {v.teacherPhone}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Moderation Actions */}
                        <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-4 md:pt-0 border-white/10">
                          <button 
                            onClick={() => setPreviewingVideo(v)}
                            className="px-4 py-3 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                          >
                            Watch
                          </button>

                          {v.status !== 'rejected' && (
                            <button 
                              onClick={() => handleSetStatus(v.id, 'rejected')}
                              disabled={isBusy}
                              className="px-5 py-3 bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
                            >
                              Scrub
                            </button>
                          )}

                          {v.status !== 'approved' && (
                            <button 
                              onClick={() => handleSetStatus(v.id, 'approved')}
                              disabled={isBusy}
                              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/40 transition-all border border-emerald-400/30 flex items-center gap-1.5"
                            >
                              <Check className="w-4 h-4" /> Verify & Publish
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteVideo(v.id)}
                            className="p-3 bg-white/5 hover:bg-rose-600/30 text-white/30 hover:text-rose-400 rounded-2xl transition-all"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center opacity-30 bg-slate-900/40 rounded-3xl border border-white/5 border-dashed">
                      <p className="text-xs font-black uppercase tracking-[0.4em]">
                        No records in Moderation Buffer
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: SYSTEM ALERTS */}
            {activeTab === 'alerts' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter">
                    System Relays & Alerts
                  </h3>
                  <span className="text-xs font-black uppercase text-indigo-400 tracking-widest">
                    {notifications.length} Total Messages
                  </span>
                </div>

                <div className="grid gap-4">
                  {notifications.length > 0 ? (
                    notifications.map(n => (
                      <div 
                        key={n.id} 
                        className="bg-slate-900/90 p-6 rounded-3xl border border-white/10 flex items-start gap-4 shadow-lg"
                      >
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg shrink-0 ${
                          n.message.includes('APPROVED') || n.message.includes('VERIFIED') || n.message.includes('LIVE')
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : n.message.includes('REJECTED') || n.message.includes('REVISION')
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                        }`}>
                          {n.message.includes('APPROVED') || n.message.includes('VERIFIED') ? '✓' : n.message.includes('REJECTED') ? '✕' : '⚡'}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-white/90 leading-relaxed">{n.message}</p>
                          <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mt-2">
                            Source: System Relay • {new Date(n.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center opacity-30 border border-dashed border-white/10 rounded-3xl">
                      <p className="text-xs font-black uppercase tracking-widest">No Alerts Received</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: FEEDBACK */}
            {activeTab === 'feedback' && (
              <div className="space-y-6 animate-fade-in">
                <h3 className="text-2xl sm:text-3xl font-black italic uppercase tracking-tighter">
                  Student Feedback Hub
                </h3>

                <div className="grid gap-4">
                  {feedback.length > 0 ? (
                    feedback.map(f => (
                      <div key={f.id} className="bg-slate-900/90 p-6 rounded-3xl border border-white/10 space-y-4">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className={`text-lg ${i < f.rating ? 'text-amber-400' : 'text-white/10'}`}>★</span>
                            ))}
                            <span className="text-xs font-black text-white/40 ml-2">{f.rating}/5 Stars</span>
                          </div>
                          <span className="text-xs font-bold text-indigo-400">{new Date(f.timestamp).toLocaleDateString()}</span>
                        </div>
                        <p className="text-base font-bold text-white/80 italic leading-relaxed">
                          "{f.comment || 'Great lesson!'}"
                        </p>
                        <p className="text-xs text-white/40 font-mono">From: {f.userEmail || 'Anonymous Student'}</p>
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center opacity-30 border border-dashed border-white/10 rounded-3xl">
                      <p className="text-xs font-black uppercase tracking-widest">No Student Feedback Yet</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: PROFILE */}
            {activeTab === 'profile' && teacher && (
              <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
                <div className="bg-slate-900/90 p-8 rounded-3xl border border-white/10 space-y-6">
                  <div className="text-center">
                    <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-3xl font-black mx-auto mb-4 shadow-xl">
                      {teacher.name.charAt(0)}
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tight">{teacher.name}</h3>
                    <p className="text-xs text-indigo-400 font-mono mt-1">{teacher.email}</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Educator Full Name</label>
                      <input 
                        type="text" 
                        value={teacher.name} 
                        onChange={e => setTeacher({...teacher, name: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Location / City</label>
                      <select 
                        value={teacher.location || 'Remote'} 
                        onChange={e => setTeacher({...teacher, location: e.target.value})}
                        className="w-full bg-slate-950 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500"
                      >
                        <option value="Remote">Remote / Virtual</option>
                        {INDIAN_LOCATIONS.map(loc => (
                          <option key={loc} value={loc}>{loc}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Contact Phone (10-Digit Mobile)</label>
                      <input 
                        type="tel" 
                        maxLength={10}
                        value={teacher.phone} 
                        onChange={e => setTeacher({...teacher, phone: e.target.value.replace(/\D/g, '')})}
                        className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500"
                      />
                    </div>

                    <button 
                      onClick={() => updateProfile(teacher)}
                      disabled={isBusy}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all mt-4"
                    >
                      {isBusy ? 'SYNCING...' : 'SAVE EDUCATOR PROFILE'}
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* PREVIEW VIDEO MODAL */}
        {previewingVideo && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-3xl z-[300] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 w-full max-w-4xl rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl max-h-[95vh] overflow-y-auto scrollable-container">
              <header className="flex justify-between items-center">
                <div>
                  <h4 className="text-xl sm:text-2xl font-black italic uppercase tracking-tighter">
                    Broadcast Preview
                  </h4>
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mt-0.5">
                    {previewingVideo.title} • {previewingVideo.topic}
                  </p>
                </div>
                <button 
                  onClick={() => setPreviewingVideo(null)} 
                  className="p-2.5 bg-white/10 hover:bg-rose-600 rounded-full transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </header>

              <div className="aspect-video bg-black rounded-2xl overflow-hidden border border-white/10">
                {previewingVideo.videoUrl ? (
                  <iframe 
                    src={getVideoEmbedUrl(previewingVideo.videoUrl || previewingVideo.externalUrl || '')!} 
                    className="w-full h-full" 
                    frameBorder="0" 
                    allowFullScreen 
                    title="Video Review"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/30 text-sm font-black uppercase">
                    No Video Stream Available
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <div className="text-xs text-white/60">
                  <p><strong className="text-white">Educator:</strong> Prof. {previewingVideo.teacherName} ({previewingVideo.teacherEmail})</p>
                  <p><strong className="text-white">Location:</strong> {previewingVideo.teacherLocation}</p>
                </div>

                <div className="flex gap-3">
                  {previewingVideo.status !== 'rejected' && (
                    <button 
                      onClick={() => handleSetStatus(previewingVideo.id, 'rejected')} 
                      className="px-6 py-3 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all"
                    >
                      Reject / Scrub
                    </button>
                  )}
                  {previewingVideo.status !== 'approved' && (
                    <button 
                      onClick={() => handleSetStatus(previewingVideo.id, 'approved')} 
                      className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all"
                    >
                      Verify & Approve Live
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NEW BROADCAST UPLOAD MODAL */}
        {isUploading && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-3xl z-[200] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-slate-900 w-full max-w-lg rounded-3xl border border-white/10 p-6 sm:p-8 space-y-6 animate-pop-in max-h-[95vh] overflow-y-auto scrollable-container shadow-2xl">
              <header className="flex justify-between items-center border-b border-white/10 pb-4">
                <div>
                  <h4 className="text-xl font-black italic uppercase tracking-tighter">
                    Upload Lesson Broadcast
                  </h4>
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                    Submit to Admin Moderation Queue
                  </p>
                </div>
                <button 
                  onClick={() => setIsUploading(false)} 
                  className="p-2 text-white/40 hover:text-white transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </header>

              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Lesson Title</label>
                  <input 
                    required 
                    type="text" 
                    placeholder="e.g. Master Calculus & Derivatives" 
                    value={uploadData.title} 
                    onChange={e => setUploadData({...uploadData, title: e.target.value})} 
                    className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500 text-sm" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Academic Subject / Topic</label>
                  <input 
                    required 
                    type="text" 
                    placeholder="e.g. Mathematics Class 12" 
                    value={uploadData.topic} 
                    onChange={e => setUploadData({...uploadData, topic: e.target.value})} 
                    className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500 text-sm" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Video Link (YouTube, Vimeo, Loom, Drive)</label>
                  <input 
                    required 
                    type="url" 
                    placeholder="https://www.youtube.com/watch?v=..." 
                    value={uploadData.url} 
                    onChange={e => setUploadData({...uploadData, url: e.target.value})} 
                    className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500 text-sm" 
                  />
                  <p className="text-[9px] text-white/40 mt-1 ml-2">Supports YouTube shorts, standard videos, Vimeo, and Google Drive links.</p>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-white/40 mb-1 block ml-2">Contact Phone (Optional)</label>
                  <input 
                    type="tel" 
                    maxLength={10}
                    placeholder="10-digit mobile number for student inquiries" 
                    value={uploadData.phone} 
                    onChange={e => setUploadData({...uploadData, phone: e.target.value.replace(/\D/g, '')})} 
                    className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl font-black text-white outline-none focus:border-indigo-500 text-sm" 
                  />
                </div>

                <div className="pt-2">
                  <button 
                    type="submit" 
                    disabled={isBusy} 
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all flex items-center justify-center gap-2"
                  >
                    {isBusy ? 'TRANSMITTING...' : 'SUBMIT TO MODERATION BUFFER'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default TeacherPortal;

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, BookOpen, GraduationCap, CheckCircle, ExternalLink, Plus, RefreshCw, 
  Sparkles, FileText, Calendar, Users, MessageSquare, Send, LogOut, 
  AlertCircle, ShieldCheck, HelpCircle, Layers, Award, ArrowRight
} from 'lucide-react';
import { 
  initGoogleAuth, 
  signInWithGoogleClassroom, 
  getCachedAccessToken, 
  googleLogout 
} from '../services/googleAuth';
import { 
  fetchCourses, 
  fetchCourseWork, 
  fetchAnnouncements, 
  fetchCourseMaterials, 
  fetchCourseRoster,
  createAnnouncement,
  createCourseWork,
  ClassroomCourse, 
  ClassroomCourseWork, 
  ClassroomAnnouncement, 
  ClassroomMaterial, 
  ClassroomPerson 
} from '../services/googleClassroomService';
import { StudentProfile } from '../types';

interface GoogleClassroomModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile?: StudentProfile | null;
  onTriggerQuiz?: (topic: string) => void;
  onTriggerWorksheet?: (topic: string) => void;
  onTriggerFlashcards?: (topic: string) => void;
  onTriggerExplainer?: (topic: string) => void;
  onAddXP?: (amount: number) => void;
}

export const GoogleClassroomModal: React.FC<GoogleClassroomModalProps> = ({
  isOpen,
  onClose,
  profile,
  onTriggerQuiz,
  onTriggerWorksheet,
  onTriggerFlashcards,
  onTriggerExplainer,
  onAddXP
}) => {
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(getCachedAccessToken());
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Classroom Data
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<ClassroomCourse | null>(null);
  const [activeTab, setActiveTab] = useState<'work' | 'announcements' | 'materials' | 'roster' | 'post'>('work');
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Course Details
  const [courseWork, setCourseWork] = useState<ClassroomCourseWork[]>([]);
  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  const [materials, setMaterials] = useState<ClassroomMaterial[]>([]);
  const [roster, setRoster] = useState<{ teachers: ClassroomPerson[]; students: ClassroomPerson[] }>({ teachers: [], students: [] });

  // Creating / Posting
  const [postType, setPostType] = useState<'announcement' | 'assignment'>('announcement');
  const [postTitle, setPostTitle] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [postSuccessMsg, setPostSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const unsubscribe = initGoogleAuth(
      (authUser, authToken) => {
        setUser(authUser);
        setToken(authToken);
        loadCourses(authToken);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );

    const existingToken = getCachedAccessToken();
    if (existingToken) {
      setToken(existingToken);
      loadCourses(existingToken);
    }

    return () => unsubscribe();
  }, [isOpen]);

  const handleSignIn = async () => {
    setIsLoadingAuth(true);
    setErrorMsg(null);
    try {
      const res = await signInWithGoogleClassroom();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        await loadCourses(res.accessToken);
        if (onAddXP) onAddXP(100);
      } else {
        setErrorMsg(null);
      }
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' || 
        err?.code === 'auth/cancelled-popup-request' ||
        err?.message?.includes('popup-closed-by-user') ||
        err?.message?.includes('cancelled-popup-request')
      ) {
        setErrorMsg(null);
      } else {
        console.error(err);
        setErrorMsg(err.message || 'Failed to sign in with Google Classroom.');
      }
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleSignOut = async () => {
    await googleLogout();
    setUser(null);
    setToken(null);
    setCourses([]);
    setSelectedCourse(null);
  };

  const loadCourses = async (authToken: string) => {
    setIsLoadingData(true);
    setErrorMsg(null);
    try {
      const fetchedCourses = await fetchCourses(authToken);
      setCourses(fetchedCourses);
      if (fetchedCourses.length > 0 && !selectedCourse) {
        selectCourse(fetchedCourses[0], authToken);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Unable to fetch Google Classroom courses. Please re-authenticate.');
    } finally {
      setIsLoadingData(false);
    }
  };

  const selectCourse = async (course: ClassroomCourse, authToken: string = token!) => {
    setSelectedCourse(course);
    setIsLoadingData(true);
    setErrorMsg(null);
    try {
      const [workData, annData, matData, rosData] = await Promise.all([
        fetchCourseWork(authToken, course.id).catch(() => []),
        fetchAnnouncements(authToken, course.id).catch(() => []),
        fetchCourseMaterials(authToken, course.id).catch(() => []),
        fetchCourseRoster(authToken, course.id).catch(() => ({ teachers: [], students: [] }))
      ]);
      setCourseWork(workData);
      setAnnouncements(annData);
      setMaterials(matData);
      setRoster(rosData);
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Failed to load course details.');
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleInitiatePost = () => {
    if (!postTitle.trim() && postType === 'assignment') {
      setErrorMsg('Please enter an assignment title.');
      return;
    }
    if (!postDesc.trim()) {
      setErrorMsg('Please enter text/description.');
      return;
    }
    setErrorMsg(null);
    setShowConfirmDialog(true);
  };

  const handleConfirmPost = async () => {
    if (!selectedCourse || !token) return;
    setIsPosting(true);
    setShowConfirmDialog(false);
    setErrorMsg(null);
    setPostSuccessMsg(null);

    try {
      if (postType === 'announcement') {
        await createAnnouncement(token, selectedCourse.id, postDesc);
        setPostSuccessMsg('Successfully posted announcement to Google Classroom!');
      } else {
        await createCourseWork(token, selectedCourse.id, postTitle, postDesc);
        setPostSuccessMsg('Successfully posted assignment to Google Classroom!');
      }
      setPostTitle('');
      setPostDesc('');
      if (onAddXP) onAddXP(50);
      // Refresh course data
      selectCourse(selectedCourse, token);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to post to Google Classroom.');
    } finally {
      setIsPosting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl border border-emerald-100"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-900 px-6 py-5 text-white relative flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center border border-white/20 shadow-inner">
              <GraduationCap className="w-7 h-7 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500/30 text-emerald-200 px-2.5 py-0.5 rounded-full border border-emerald-400/20">
                  Google Workspace
                </span>
                {token && (
                  <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-400 text-slate-950 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Connected
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2 mt-0.5">
                Google Classroom Hub
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {token && user && (
              <div className="hidden sm:flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/15">
                {user.photoURL && (
                  <img src={user.photoURL} alt="Avatar" className="w-6 h-6 rounded-full border border-white/30" />
                )}
                <span className="text-xs font-bold text-emerald-100 truncate max-w-[120px]">
                  {user.displayName || user.email}
                </span>
                <button 
                  onClick={handleSignOut}
                  className="p-1 hover:bg-white/20 rounded-lg transition-all text-emerald-200 hover:text-white"
                  title="Sign Out of Google Classroom"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
            <button 
              onClick={onClose} 
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white border border-white/20"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6 flex flex-col gap-6">
          {!token ? (
            /* Sign In Prompt */
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center max-w-lg mx-auto">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-700 rounded-3xl flex items-center justify-center mb-6 shadow-xl border border-emerald-200">
                <GraduationCap className="w-10 h-10" />
              </div>

              <h3 className="text-2xl font-black text-slate-900 mb-2">Connect Your Google Classroom</h3>
              <p className="text-sm text-slate-600 mb-8 leading-relaxed">
                Sync your active enrolled courses, assignments, and class announcements directly with XeloStudy to generate personalized quizzes, flashcards, and interactive revision notes!
              </p>

              {errorMsg && (
                <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {errorMsg}
                </div>
              )}

              {/* Official Google Material Sign-in Button */}
              <button
                onClick={handleSignIn}
                disabled={isLoadingAuth}
                className="group relative flex items-center justify-center gap-3 px-8 py-4 bg-white hover:bg-slate-50 text-slate-700 border-2 border-slate-200 rounded-2xl shadow-xl hover:shadow-2xl font-bold text-base transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
              >
                <svg className="w-6 h-6" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                {isLoadingAuth ? 'Connecting to Google...' : 'Sign in with Google Classroom'}
              </button>

              <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                OAuth Access is authorized with end-user permissions only.
              </div>
            </div>
          ) : (
            /* Main Classroom Content */
            <div className="flex flex-col md:flex-row gap-6 h-full min-h-[500px]">
              {/* Course List Sidebar */}
              <div className="w-full md:w-72 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col shrink-0">
                <div className="flex items-center justify-between mb-3 px-1">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-emerald-600" /> My Classes ({courses.length})
                  </h3>
                  <button 
                    onClick={() => loadCourses(token!)} 
                    disabled={isLoadingData}
                    className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-slate-100 rounded-lg transition-all"
                    title="Refresh Courses"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {courses.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No active Google Classroom courses found for this account.
                    </div>
                  ) : (
                    courses.map((course) => {
                      const isSelected = selectedCourse?.id === course.id;
                      return (
                        <button
                          key={course.id}
                          onClick={() => selectCourse(course)}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1 ${
                            isSelected 
                              ? 'bg-emerald-50/80 border-emerald-500 shadow-md ring-2 ring-emerald-500/20' 
                              : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50/80'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-sm text-slate-900 line-clamp-1">
                              {course.name}
                            </span>
                          </div>
                          {course.section && (
                            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-md self-start">
                              {course.section}
                            </span>
                          )}
                          {course.room && (
                            <span className="text-[10px] text-slate-400">
                              Room: {course.room}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Selected Course Detail Panel */}
              <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
                {selectedCourse ? (
                  <>
                    {/* Course Banner */}
                    <div className="bg-gradient-to-r from-emerald-600 to-teal-800 p-5 text-white flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                          {selectedCourse.section || 'Active Course'}
                        </span>
                        <h2 className="text-xl font-black mt-1 text-white">{selectedCourse.name}</h2>
                        {selectedCourse.descriptionHeading && (
                          <p className="text-xs text-emerald-100 mt-0.5 line-clamp-1">{selectedCourse.descriptionHeading}</p>
                        )}
                      </div>
                      {selectedCourse.alternateLink && (
                        <a 
                          href={selectedCourse.alternateLink} 
                          target="_blank" 
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 border border-white/20 transition-all"
                        >
                          Open in Classroom <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex border-b border-slate-100 px-4 pt-3 bg-slate-50/50 gap-2 overflow-x-auto">
                      {[
                        { id: 'work', label: 'Assignments', icon: Calendar, count: courseWork.length },
                        { id: 'announcements', label: 'Announcements', icon: MessageSquare, count: announcements.length },
                        { id: 'materials', label: 'Materials', icon: Layers, count: materials.length },
                        { id: 'roster', label: 'Roster', icon: Users, count: roster.teachers.length + roster.students.length },
                        { id: 'post', label: 'Post to Class', icon: Plus, highlight: true }
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-xl text-xs font-extrabold transition-all border-b-2 -mb-px whitespace-nowrap ${
                              isActive
                                ? 'bg-white border-emerald-600 text-emerald-800 shadow-sm'
                                : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                            } ${tab.highlight ? 'text-emerald-600 font-black' : ''}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {tab.label}
                            {tab.count !== undefined && (
                              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                              }`}>
                                {tab.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Tab Body */}
                    <div className="flex-1 overflow-y-auto p-5">
                      {errorMsg && (
                        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {errorMsg}
                        </div>
                      )}

                      {postSuccessMsg && (
                        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                          {postSuccessMsg}
                        </div>
                      )}

                      {isLoadingData ? (
                        <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
                          <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
                          <span className="text-xs font-bold">Syncing Google Classroom data...</span>
                        </div>
                      ) : activeTab === 'work' ? (
                        /* Assignments / Coursework Tab */
                        <div className="space-y-4">
                          {courseWork.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                              No assignments found for this course.
                            </div>
                          ) : (
                            courseWork.map((work) => (
                              <div key={work.id} className="p-4 rounded-2xl border border-slate-200/80 hover:border-emerald-200 bg-white shadow-xs transition-all space-y-3">
                                <div className="flex justify-between items-start gap-3">
                                  <div>
                                    <h4 className="font-extrabold text-sm text-slate-900">{work.title}</h4>
                                    {work.dueDate && (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md mt-1">
                                        <Calendar className="w-3 h-3" /> Due: {work.dueDate.year}-{work.dueDate.month}-{work.dueDate.day}
                                      </span>
                                    )}
                                  </div>
                                  {work.alternateLink && (
                                    <a 
                                      href={work.alternateLink} 
                                      target="_blank" 
                                      rel="noreferrer"
                                      className="text-xs text-emerald-600 hover:underline flex items-center gap-1 font-bold shrink-0"
                                    >
                                      Classroom <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>

                                {work.description && (
                                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100 line-clamp-3">
                                    {work.description}
                                  </p>
                                )}

                                {/* AI Generator Quick Actions */}
                                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3 text-emerald-500" /> Study Engine:
                                  </span>
                                  {onTriggerQuiz && (
                                    <button 
                                      onClick={() => {
                                        onClose();
                                        onTriggerQuiz(`${selectedCourse.name} - ${work.title}: ${work.description || ''}`);
                                      }}
                                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                    >
                                      📝 Quiz
                                    </button>
                                  )}
                                  {onTriggerFlashcards && (
                                    <button 
                                      onClick={() => {
                                        onClose();
                                        onTriggerFlashcards(`${selectedCourse.name} - ${work.title}`);
                                      }}
                                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                    >
                                      🎴 Flashcards
                                    </button>
                                  )}
                                  {onTriggerExplainer && (
                                    <button 
                                      onClick={() => {
                                        onClose();
                                        onTriggerExplainer(`${selectedCourse.name} - ${work.title}: ${work.description || ''}`);
                                      }}
                                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                                    >
                                      ✨ Explainer
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      ) : activeTab === 'announcements' ? (
                        /* Announcements Tab */
                        <div className="space-y-4">
                          {announcements.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                              No announcements in this class yet.
                            </div>
                          ) : (
                            announcements.map((ann) => (
                              <div key={ann.id} className="p-4 rounded-2xl border border-slate-200/80 bg-white shadow-xs space-y-2">
                                <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                                  <span>Posted Announcement</span>
                                  {ann.creationTime && (
                                    <span>{new Date(ann.creationTime).toLocaleDateString()}</span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                                  {ann.text}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      ) : activeTab === 'materials' ? (
                        /* Materials Tab */
                        <div className="space-y-3">
                          {materials.length === 0 ? (
                            <div className="py-12 text-center text-slate-400 text-xs">
                              No course materials uploaded yet.
                            </div>
                          ) : (
                            materials.map((mat) => (
                              <div key={mat.id} className="p-4 rounded-2xl border border-slate-200/80 bg-white flex items-center justify-between">
                                <div>
                                  <h4 className="font-extrabold text-sm text-slate-900">{mat.title}</h4>
                                  {mat.description && (
                                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{mat.description}</p>
                                  )}
                                </div>
                                {mat.alternateLink && (
                                  <a 
                                    href={mat.alternateLink} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="p-2 bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 rounded-xl transition-all"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      ) : activeTab === 'roster' ? (
                        /* Roster Tab */
                        <div className="space-y-6">
                          <div>
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Teachers ({roster.teachers.length})</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {roster.teachers.map((t, idx) => (
                                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center gap-3">
                                  {t.profile?.photoUrl ? (
                                    <img src={t.profile.photoUrl} alt="Avatar" className="w-8 h-8 rounded-full border" />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                                      {t.profile?.name?.fullName?.charAt(0) || 'T'}
                                    </div>
                                  )}
                                  <div>
                                    <span className="text-xs font-bold text-slate-900 block">{t.profile?.name?.fullName || 'Teacher'}</span>
                                    <span className="text-[10px] text-slate-400 block">{t.profile?.emailAddress}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div>
                            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Students ({roster.students.length})</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {roster.students.map((s, idx) => (
                                <div key={idx} className="p-2.5 bg-white rounded-xl border border-slate-100 flex items-center gap-3">
                                  {s.profile?.photoUrl ? (
                                    <img src={s.profile.photoUrl} alt="Avatar" className="w-7 h-7 rounded-full border" />
                                  ) : (
                                    <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs">
                                      {s.profile?.name?.fullName?.charAt(0) || 'S'}
                                    </div>
                                  )}
                                  <span className="text-xs font-medium text-slate-800 truncate">{s.profile?.name?.fullName || 'Student'}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Post to Class Tab (With Explicit User Confirmation) */
                        <div className="max-w-lg mx-auto space-y-4">
                          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl text-xs text-emerald-900 leading-relaxed">
                            <span className="font-bold block mb-1">📢 Post Content to Google Classroom</span>
                            Share announcements or new assignments directly to <strong>{selectedCourse.name}</strong>.
                          </div>

                          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                            <button
                              onClick={() => setPostType('announcement')}
                              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                                postType === 'announcement' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-500'
                              }`}
                            >
                              Announcement
                            </button>
                            <button
                              onClick={() => setPostType('assignment')}
                              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                                postType === 'assignment' ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-500'
                              }`}
                            >
                              Assignment
                            </button>
                          </div>

                          {postType === 'assignment' && (
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Assignment Title</label>
                              <input 
                                type="text"
                                value={postTitle}
                                onChange={(e) => setPostTitle(e.target.value)}
                                placeholder="e.g., Chapter 4 Chemistry Revision Sheet"
                                className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              {postType === 'announcement' ? 'Announcement Message' : 'Assignment Instructions / Content'}
                            </label>
                            <textarea 
                              value={postDesc}
                              onChange={(e) => setPostDesc(e.target.value)}
                              rows={5}
                              placeholder={postType === 'announcement' ? 'Write class update here...' : 'Provide details and instructions for students...'}
                              className="w-full px-4 py-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>

                          <button
                            onClick={handleInitiatePost}
                            disabled={isPosting}
                            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2"
                          >
                            <Send className="w-4 h-4" /> Post to {selectedCourse.name}
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                    <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
                    <p className="text-xs font-bold">Select a class on the left to view assignments and announcements.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Explicit Confirmation Modal for Mutating/Posting Operations */}
        {showConfirmDialog && (
          <div className="fixed inset-0 z-[110] bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center gap-3 text-amber-600">
                <AlertCircle className="w-6 h-6 shrink-0" />
                <h3 className="font-extrabold text-base text-slate-900">Confirm Post to Google Classroom</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                You are about to publish a {postType} to <strong>{selectedCourse?.name}</strong> on Google Classroom.
              </p>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 line-clamp-3">
                {postTitle && <span className="font-bold block">{postTitle}</span>}
                {postDesc}
              </div>
              <p className="text-[11px] text-slate-400">
                This will be visible to all students and teachers enrolled in this class.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button 
                  onClick={() => setShowConfirmDialog(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleConfirmPost}
                  className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md"
                >
                  Confirm & Post
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc, 
  onSnapshot, 
  updateDoc, 
  increment 
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { TeacherProfile, Video, Feedback, TeacherNotification } from '../types';

const TEACHERS_KEY = 'xeloStudyTeachers';
const BROADCASTS_KEY = 'xeloStudyBroadcasts';
const NOTIFICATIONS_KEY = 'xeloStudyTeacherNotifications';
const FEEDBACK_KEY = 'xeloStudyFeedback';

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with custom database ID if specified
const configWithDbId = firebaseConfig as any;
export const db = configWithDbId.firestoreDatabaseId && configWithDbId.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, configWithDbId.firestoreDatabaseId)
  : getFirestore(app);

// Helper to sanitize document keys
const sanitizeDocId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '_');

// --- TEACHERS ---
export const subscribeTeachers = (onUpdate: (teachers: TeacherProfile[]) => void) => {
  const colRef = collection(db, 'teachers');
  return onSnapshot(colRef, (snapshot) => {
    const teachersList: TeacherProfile[] = [];
    snapshot.forEach(docSnap => {
      teachersList.push(docSnap.data() as TeacherProfile);
    });
    if (teachersList.length > 0) {
      localStorage.setItem(TEACHERS_KEY, JSON.stringify(teachersList));
      onUpdate(teachersList);
    }
  }, (err) => {
    console.warn('Firestore teachers subscription offline/error:', err);
  });
};

export const upsertTeacherProfile = async (teacher: TeacherProfile): Promise<void> => {
  try {
    const docId = sanitizeDocId(teacher.email.toLowerCase());
    const docRef = doc(db, 'teachers', docId);
    await setDoc(docRef, { ...teacher, updatedAt: Date.now() }, { merge: true });
    
    // Update local storage
    const stored: TeacherProfile[] = JSON.parse(localStorage.getItem(TEACHERS_KEY) || '[]');
    const filtered = stored.filter(t => t.email.toLowerCase() !== teacher.email.toLowerCase());
    localStorage.setItem(TEACHERS_KEY, JSON.stringify([teacher, ...filtered]));
  } catch (err) {
    console.error('Error saving teacher to Firestore:', err);
    // Fallback to localStorage
    const stored: TeacherProfile[] = JSON.parse(localStorage.getItem(TEACHERS_KEY) || '[]');
    const filtered = stored.filter(t => t.email.toLowerCase() !== teacher.email.toLowerCase());
    localStorage.setItem(TEACHERS_KEY, JSON.stringify([teacher, ...filtered]));
  }
};

export const fetchTeacherProfile = async (email: string): Promise<TeacherProfile | null> => {
  try {
    const docId = sanitizeDocId(email.toLowerCase());
    const docRef = doc(db, 'teachers', docId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }
  } catch (err) {
    console.warn('Firestore fetch teacher profile failed:', err);
  }
  // Local storage fallback
  const stored: TeacherProfile[] = JSON.parse(localStorage.getItem(TEACHERS_KEY) || '[]');
  return stored.find(t => t.email.toLowerCase() === email.toLowerCase()) || null;
};

// --- BROADCASTS / VIDEOS ---
export const subscribeBroadcasts = (onUpdate: (videos: Video[]) => void) => {
  const colRef = collection(db, 'broadcasts');
  return onSnapshot(colRef, (snapshot) => {
    const vids: Video[] = [];
    snapshot.forEach(docSnap => {
      vids.push(docSnap.data() as Video);
    });
    // Sort newest first
    vids.sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0));
    if (vids.length > 0) {
      localStorage.setItem(BROADCASTS_KEY, JSON.stringify(vids));
    }
    onUpdate(vids);
  }, (err) => {
    console.warn('Firestore broadcasts subscription offline/error:', err);
  });
};

export const saveBroadcastVideo = async (video: Video): Promise<void> => {
  try {
    const docRef = doc(db, 'broadcasts', video.id);
    await setDoc(docRef, video, { merge: true });
    
    // Update local storage
    const stored: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    const updated = [video, ...stored.filter(v => v.id !== video.id)];
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving broadcast to Firestore:', err);
    const stored: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    const updated = [video, ...stored.filter(v => v.id !== video.id)];
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
  }
};

export const deleteBroadcastVideo = async (videoId: string): Promise<void> => {
  try {
    const docRef = doc(db, 'broadcasts', videoId);
    await deleteDoc(docRef);
  } catch (err) {
    console.warn('Error deleting broadcast from Firestore:', err);
  } finally {
    const stored: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    const updated = stored.filter(v => v.id !== videoId);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
  }
};

export const updateBroadcastStatus = async (videoId: string, status: 'approved' | 'rejected' | 'pending'): Promise<void> => {
  try {
    const docRef = doc(db, 'broadcasts', videoId);
    await updateDoc(docRef, { status });
  } catch (err) {
    console.warn('Error updating broadcast status in Firestore:', err);
  } finally {
    const stored: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    const updated = stored.map(v => v.id === videoId ? { ...v, status } : v);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
  }
};

export const incrementVideoLikesInDb = async (videoId: string): Promise<void> => {
  try {
    const docRef = doc(db, 'broadcasts', videoId);
    await updateDoc(docRef, { likes: increment(1) });
  } catch (err) {
    console.warn('Error incrementing likes in Firestore:', err);
  } finally {
    const stored: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    const updated = stored.map(v => v.id === videoId ? { ...v, likes: (v.likes || 0) + 1 } : v);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
  }
};

export const incrementVideoViewsInDb = async (videoId: string): Promise<void> => {
  try {
    const docRef = doc(db, 'broadcasts', videoId);
    await updateDoc(docRef, { views: increment(1) });
  } catch (err) {
    console.warn('Error incrementing views in Firestore:', err);
  } finally {
    const stored: Video[] = JSON.parse(localStorage.getItem(BROADCASTS_KEY) || '[]');
    const updated = stored.map(v => v.id === videoId ? { ...v, views: (v.views || 0) + 1 } : v);
    localStorage.setItem(BROADCASTS_KEY, JSON.stringify(updated));
  }
};

// --- TEACHER NOTIFICATIONS ---
export const subscribeNotifications = (targetEmail: string, isAdmin: boolean, onUpdate: (notifs: TeacherNotification[]) => void) => {
  const colRef = collection(db, 'teacher_notifications');
  return onSnapshot(colRef, (snapshot) => {
    const notifs: TeacherNotification[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data() as TeacherNotification;
      if (isAdmin || (data.targetEmail && data.targetEmail.toLowerCase() === targetEmail.toLowerCase())) {
        notifs.push(data);
      }
    });
    notifs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    if (notifs.length > 0) {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifs));
    }
    onUpdate(notifs);
  }, (err) => {
    console.warn('Firestore notifications subscription offline/error:', err);
  });
};

export const sendTeacherNotification = async (notif: TeacherNotification): Promise<void> => {
  try {
    const docRef = doc(db, 'teacher_notifications', notif.id);
    await setDoc(docRef, notif, { merge: true });
    
    const stored: TeacherNotification[] = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([notif, ...stored.filter(n => n.id !== notif.id)]));
  } catch (err) {
    console.error('Error saving notification to Firestore:', err);
    const stored: TeacherNotification[] = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([notif, ...stored.filter(n => n.id !== notif.id)]));
  }
};

// --- FEEDBACK ---
export const subscribeFeedback = (onUpdate: (feedbacks: Feedback[]) => void) => {
  const colRef = collection(db, 'feedback');
  return onSnapshot(colRef, (snapshot) => {
    const feedbacks: Feedback[] = [];
    snapshot.forEach(docSnap => {
      feedbacks.push(docSnap.data() as Feedback);
    });
    feedbacks.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    if (feedbacks.length > 0) {
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedbacks));
    }
    onUpdate(feedbacks);
  }, (err) => {
    console.warn('Firestore feedback subscription offline/error:', err);
  });
};

export const sendFeedbackDoc = async (feedback: Feedback): Promise<void> => {
  try {
    const docRef = doc(db, 'feedback', feedback.id);
    await setDoc(docRef, feedback, { merge: true });
    
    const stored: Feedback[] = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify([feedback, ...stored.filter(f => f.id !== feedback.id)]));
  } catch (err) {
    console.error('Error saving feedback to Firestore:', err);
    const stored: Feedback[] = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify([feedback, ...stored.filter(f => f.id !== feedback.id)]));
  }
};

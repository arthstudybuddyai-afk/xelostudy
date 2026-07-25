export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  descriptionHeading?: string;
  description?: string;
  room?: string;
  ownerId?: string;
  creationTime?: string;
  courseState?: string;
  alternateLink?: string;
  teacherGroupEmail?: string;
  courseGroupEmail?: string;
}

export interface ClassroomCourseWork {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  materials?: any[];
  state?: string;
  alternateLink?: string;
  creationTime?: string;
  dueDate?: { year: number; month: number; day: number };
  dueTime?: { hours?: number; minutes?: number };
  maxPoints?: number;
  workType?: string;
  associatedWithDeveloper?: boolean;
}

export interface ClassroomAnnouncement {
  id: string;
  courseId: string;
  text: string;
  materials?: any[];
  state?: string;
  alternateLink?: string;
  creationTime?: string;
}

export interface ClassroomMaterial {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  materials?: any[];
  state?: string;
  alternateLink?: string;
  creationTime?: string;
}

export interface ClassroomPerson {
  userId: string;
  courseId: string;
  profile?: {
    name?: { fullName?: string };
    emailAddress?: string;
    photoUrl?: string;
  };
}

export async function fetchCourses(accessToken: string): Promise<ClassroomCourse[]> {
  const res = await fetch('https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Google Classroom API error (${res.status}): ${errorText}`);
  }
  const data = await res.json();
  return data.courses || [];
}

export async function fetchCourseWork(accessToken: string, courseId: string): Promise<ClassroomCourseWork[]> {
  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/courseWork`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Google Classroom API error (${res.status}): ${errorText}`);
  }
  const data = await res.json();
  return data.courseWork || [];
}

export async function fetchAnnouncements(accessToken: string, courseId: string): Promise<ClassroomAnnouncement[]> {
  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/announcements`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Google Classroom API error (${res.status}): ${errorText}`);
  }
  const data = await res.json();
  return data.announcements || [];
}

export async function fetchCourseMaterials(accessToken: string, courseId: string): Promise<ClassroomMaterial[]> {
  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/courseWorkMaterials`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Google Classroom API error (${res.status}): ${errorText}`);
  }
  const data = await res.json();
  return data.courseWorkMaterial || [];
}

export async function fetchCourseRoster(accessToken: string, courseId: string): Promise<{ teachers: ClassroomPerson[]; students: ClassroomPerson[] }> {
  const [teachersRes, studentsRes] = await Promise.all([
    fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/teachers`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/students`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  ]);

  const teachersData = teachersRes.ok ? await teachersRes.json() : {};
  const studentsData = studentsRes.ok ? await studentsRes.json() : {};

  return {
    teachers: teachersData.teachers || [],
    students: studentsData.students || []
  };
}

export async function createAnnouncement(accessToken: string, courseId: string, text: string): Promise<ClassroomAnnouncement> {
  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/announcements`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text,
      state: 'PUBLISHED'
    })
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Failed to post announcement (${res.status}): ${errorText}`);
  }
  return await res.json();
}

export async function createCourseWork(
  accessToken: string, 
  courseId: string, 
  title: string, 
  description?: string, 
  dueDate?: { year: number; month: number; day: number }
): Promise<ClassroomCourseWork> {
  const payload: any = {
    title,
    description,
    workType: 'ASSIGNMENT',
    state: 'PUBLISHED'
  };
  if (dueDate) {
    payload.dueDate = dueDate;
    payload.dueTime = { hours: 23, minutes: 59 };
  }

  const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/courseWork`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Failed to create assignment (${res.status}): ${errorText}`);
  }
  return await res.json();
}

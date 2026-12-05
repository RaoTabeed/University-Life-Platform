// Sample data. "Today" is fixed to Friday 4 December 2026 so every run looks the same.
export type Role = 'student' | 'organiser' | 'head' | 'teacher';
export const ROLE_LABEL: Record<Role, string> = { student: 'Student', organiser: 'Event Admin', head: 'University Head', teacher: 'Teacher' };
export const ROLE_HOME: Record<Role, string> = { student: '/student/home', organiser: '/organiser/home', head: '/head/home', teacher: '/teacher/home' };

export type User = { id: string; name: string; email: string; password: string; role: Role; rollNo?: string; title?: string; society?: string; department?: string };

export const USERS: User[] = [
  { id: 'u1', name: 'Areeba Naveed', email: 'areeba@nu.edu.pk', password: 'student123', role: 'student', rollNo: '24F-0101', department: 'BS Computer Science' },
  { id: 'u2', name: 'Hamza Tariq', email: 'hamza@nu.edu.pk', password: 'admin1234', role: 'organiser', rollNo: '23F-0420', society: 'Computing Society' },
  { id: 'u3', name: 'Dr. Sana Malik', email: 'head@nu.edu.pk', password: 'head1234', role: 'head', title: 'Director, Student Affairs' },
  { id: 'u4', name: 'Dr. Imran Ali', email: 'teacher@nu.edu.pk', password: 'teacher123', role: 'teacher', title: 'Assistant Professor, Computer Science' },
];

/* ---------- Dates ---------- */
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const TODAY = new Date(2026, 11, 4);
export const dayLabel = (d: Date) => `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
// Reads labels such as "Wed 9 Dec" or "Wed 9 Dec, 10:00 AM" (year is always the current term).
export function parseDay(label: string): Date | null {
  const m = /^\w{3} (\d{1,2}) (\w{3})/.exec(label);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2]);
  return month < 0 ? null : new Date(TODAY.getFullYear(), month, +m[1]);
}
export const daysFromToday = (label: string) => {
  const d = parseDay(label);
  return d ? Math.round((d.getTime() - TODAY.getTime()) / 86400000) : null;
};

/* ---------- Events ---------- */
export type EventStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type TimeOption = { date: string; time: string; clashes: number };
export type UniEvent = {
  id: string; title: string; society: string; date: string; time: string; duration: string; venue: string;
  deadline: string; seatsLeft: number; capacity: number; about: string; status: EventStatus;
  clash?: string; audience: string; audienceClashes?: number; submittedBy?: string; submittedOn?: string; rejectReason?: string;
  options?: TimeOption[];
};

export const EVENTS: UniEvent[] = [
  { id: 'e1', title: 'Design Thinking Seminar', society: 'Computing Society', date: 'Fri 11 Dec', time: '2:00 PM', duration: '90 min', venue: 'Hall A, Academic Block', deadline: 'Thu 10 Dec, 11:59 PM', seatsLeft: 42, capacity: 120, status: 'approved', clash: 'Quiz 3 — CS3001 Computer Networks, 3:00 PM', audience: 'All BS students', audienceClashes: 6, about: 'A hands-on session on empathy maps and rapid prototyping. Open to all BS students. Bring a laptop.' },
  { id: 'e2', title: 'Campus Coding Competition', society: 'Computing Society', date: 'Thu 17 Dec', time: '10:00 AM', duration: '4 hours', venue: 'Lab 2 and Lab 3', deadline: 'Mon 14 Dec, 11:59 PM', seatsLeft: 18, capacity: 60, status: 'approved', audience: 'BSCS and BSSE', audienceClashes: 0, about: 'Solve 6 problems in teams of two. Prizes for the top three teams. Lunch provided.' },
  { id: 'e3', title: 'Winter Music Night', society: 'Arts & Culture Society', date: 'Sat 12 Dec', time: '6:00 PM', duration: '3 hours', venue: 'Open Air Theatre', deadline: 'Wed 9 Dec, 11:59 PM', seatsLeft: 0, capacity: 300, status: 'approved', audience: 'All students', audienceClashes: 0, about: 'Live performances by student bands. Seats are first come, first served.' },
  { id: 'e4', title: 'Tech Talk: AI in Healthcare', society: 'Computing Society', date: 'Tue 15 Dec', time: '11:30 AM', duration: '60 min', venue: 'Auditorium', deadline: 'Mon 14 Dec, 5:00 PM', seatsLeft: 200, capacity: 200, status: 'pending', audience: 'All BS students', audienceClashes: 14, submittedBy: 'Hamza Tariq', submittedOn: 'Wed 2 Dec', about: 'Guest speaker from a Lahore health-tech start-up on how machine learning is used in diagnosis.',
    options: [{ date: 'Tue 15 Dec', time: '11:30 AM', clashes: 14 }, { date: 'Wed 16 Dec', time: '3:30 PM', clashes: 9 }] },
  { id: 'e5', title: 'Inter-Department Futsal Cup', society: 'Sports Society', date: 'Mon 21 Dec', time: '3:00 PM', duration: '3 hours', venue: 'Sports Ground', deadline: 'Fri 18 Dec, 11:59 PM', seatsLeft: 64, capacity: 64, status: 'pending', audience: 'All students', audienceClashes: 22, submittedBy: 'Bilal Khan', submittedOn: 'Thu 3 Dec', about: 'Eight teams of eight. Register as a team captain; players are added later.' },
  { id: 'e6', title: 'Debate Open: Tech and Society', society: 'Literary Society', date: 'Wed 16 Dec', time: '1:00 PM', duration: '2 hours', venue: 'Room 303', deadline: 'Tue 15 Dec, 11:59 PM', seatsLeft: 80, capacity: 80, status: 'pending', audience: 'All students', audienceClashes: 31, submittedBy: 'Zara Ahmed', submittedOn: 'Fri 4 Dec', about: 'British Parliamentary format debate open to all students. Judges from the faculty.' },
  { id: 'e7', title: 'Git and GitHub Workshop', society: 'Computing Society', date: 'Not set', time: '—', duration: '2 hours', venue: 'Lab 1', deadline: '—', seatsLeft: 40, capacity: 40, status: 'draft', audience: 'BS 1st–3rd semester', about: 'Beginner workshop on version control. Draft — times not chosen yet.' },
];

// Choices offered by the Create event wizard.
export const VENUES = ['Hall A, Academic Block', 'Auditorium', 'Lab 1', 'Lab 2 and Lab 3', 'Room 303', 'Open Air Theatre', 'Sports Ground'];
export const DURATIONS = ['60 min', '90 min', '2 hours', '3 hours', '4 hours'];
export const TIME_SLOTS = ['10:00 AM', '11:30 AM', '1:00 PM', '2:00 PM', '3:30 PM', '5:00 PM', '6:00 PM'];
export const AUDIENCES: Record<string, number> = { 'All students': 80, 'All BS students': 60, 'BSCS and BSSE': 40, 'BS 1st–3rd semester': 30, 'Final-year project leads': 8 };
// Privacy: clash counts are hidden for audiences smaller than this, because a count could identify a student.
export const MIN_COHORT = 10;
export const clashLabel = (n: number) => (n < 0 ? 'Counts hidden' : `${n} clashes`);

// Mock clash service: how many students in the audience have a class, quiz or deadline at that time.
// Mornings clash with lectures, evenings and Saturdays are mostly free. Deterministic so results are repeatable.
export function estimateClashes(date: string, time: string, audience: string): number {
  const d = parseDay(date);
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(time);
  if (!d || !m) return 0;
  const hour = (+m[1] % 12) + (m[3] === 'PM' ? 12 : 0);
  const factor = d.getDay() === 6 ? 0.03 : hour < 12 ? 0.5 : hour < 14 ? 0.32 : hour < 17 ? 0.18 : 0.04;
  return Math.round((AUDIENCES[audience] ?? 50) * factor) + ((d.getDate() * 7 + hour) % 5);
}
// Upcoming days an event can be held on: from Monday next week, two weeks ahead, no Sundays.
export const EVENT_DAYS = Array.from({ length: 16 }, (_, i) => addDays(TODAY, i + 3)).filter((d) => d.getDay() !== 0).map(dayLabel);

/* ---------- Notifications ---------- */
export type NoteCategory = 'Academic' | 'Deadlines' | 'Societies' | 'Approvals' | 'Classes';
export type Note = { id: string; role: Role | 'all'; society?: string; category: NoteCategory; title: string; body: string; time: string; unread: boolean; link?: string };
export const NOTIFICATIONS: Note[] = [
  { id: 'n1', role: 'student', category: 'Academic', title: 'Room changed', body: 'CS3001 Computer Networks moved to Room 214 today at 11:30 AM.', time: '8:05 AM', unread: true },
  { id: 'n2', role: 'student', category: 'Deadlines', title: 'Deadline in 2 days', body: 'Applied HCI — Final project report is due Sun 6 Dec, 11:55 PM.', time: '7:30 AM', unread: true, link: '/assignment/i2?course=c1' },
  { id: 'n3', role: 'student', category: 'Societies', title: 'New event: Design Thinking Seminar', body: 'Computing Society · Fri 11 Dec, 2:00 PM. Register by Thu 10 Dec.', time: 'Yesterday', unread: true, link: '/event/e1' },
  { id: 'n4', role: 'student', category: 'Academic', title: 'Quiz 3 moved to Wednesday', body: 'CS3001 · Posted by the course teacher.', time: 'Yesterday', unread: false, link: '/course/c2' },
  { id: 'n5', role: 'organiser', society: 'Computing Society', category: 'Approvals', title: 'Event approved', body: 'Design Thinking Seminar was approved by Student Affairs.', time: '9:10 AM', unread: true, link: '/event/e1' },
  { id: 'n6', role: 'organiser', society: 'Computing Society', category: 'Societies', title: '12 new registrations', body: 'Campus Coding Competition now has 42 of 60 seats filled.', time: 'Yesterday', unread: true, link: '/event/e2' },
  { id: 'n7', role: 'organiser', society: 'Computing Society', category: 'Approvals', title: 'Waiting for approval', body: 'Tech Talk: AI in Healthcare was sent to Student Affairs.', time: 'Wed', unread: false, link: '/event/e4' },
  { id: 'n8', role: 'head', category: 'Approvals', title: '3 events waiting for review', body: 'The oldest request was submitted on Wed 2 Dec.', time: '8:00 AM', unread: true, link: '/head/home' },
  { id: 'n9', role: 'head', category: 'Societies', title: 'Venue conflict avoided', body: 'Hall A is booked on Fri 11 Dec, 2:00–3:30 PM.', time: 'Yesterday', unread: false },
  { id: 'n10', role: 'teacher', category: 'Classes', title: '18 submissions to review', body: 'CS3014 Applied HCI — Assignment 2.', time: '9:40 AM', unread: true, link: '/course/c1' },
  { id: 'n11', role: 'teacher', category: 'Classes', title: 'Room changed for your class', body: 'CS3001 now in Room 214 today at 11:30 AM.', time: '8:05 AM', unread: true, link: '/course/c2' },
];

/* ---------- Notification preferences ---------- */
export type SummaryMode = 'Daily' | 'Weekly' | 'Off';
export type Prefs = {
  categories: Record<string, boolean>;
  summary: SummaryMode; summaryTime: string;
  quiet: boolean; quietFrom: string; quietTo: string;
  reminders: string[];
};
// Categories (Academic, Deadlines, Society events); staff get the ones their role receives.
export const PREF_CATEGORIES: Record<Role, { key: string; label: string; help: string }[]> = {
  student: [
    { key: 'academic', label: 'Academic', help: 'Announcements and class updates from your teachers' },
    { key: 'deadlines', label: 'Deadlines', help: 'Assignments and quizzes that are due soon' },
    { key: 'societies', label: 'Society events', help: 'New events and changes from societies you follow' },
  ],
  organiser: [
    { key: 'approvals', label: 'Approvals', help: 'When Student Affairs approves or returns your event' },
    { key: 'registrations', label: 'Registrations', help: 'How many students registered for your events' },
  ],
  head: [{ key: 'approvals', label: 'Approval requests', help: 'New events waiting for your review' }],
  teacher: [
    { key: 'classes', label: 'Classes', help: 'Room changes and cancellations for your classes' },
    { key: 'submissions', label: 'Submissions', help: 'Work your students turn in' },
  ],
};
export const REMINDER_OPTIONS = ['1 week before', '1 day before', 'On the day'];
export const PREF_TIMES = ['6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '12:00 PM', '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM', '10:00 PM', '11:00 PM'];
// Recommended settings (a day-before and a same-day reminder; summary in the evening; quiet at night).
export const defaultPrefs = (role: Role): Prefs => ({
  categories: Object.fromEntries(PREF_CATEGORIES[role].map((c) => [c.key, true])),
  summary: 'Daily', summaryTime: '8:00 PM',
  quiet: true, quietFrom: '11:00 PM', quietTo: '7:00 AM',
  reminders: ['1 day before', 'On the day'],
});

/* ---------- Student timetable ---------- */// Weekly classes (day: 1 = Monday … 5 = Friday) used by Calendar.
export type Slot = { id: string; day: number; time: string; title: string; room: string };
export const TIMETABLE: Slot[] = [
  { id: 't1', day: 1, time: '8:30 AM', title: 'EE3009 Comp. Architecture', room: 'Room 108' },
  { id: 't2', day: 1, time: '10:00 AM', title: 'CS3014 Applied HCI', room: 'Room 303' },
  { id: 't3', day: 2, time: '11:30 AM', title: 'CS3001 Computer Networks', room: 'Room 207' },
  { id: 't4', day: 2, time: '1:00 PM', title: 'MT2005 Probability and Statistics', room: 'Room 112' },
  { id: 't5', day: 3, time: '8:30 AM', title: 'EE3009 Comp. Architecture', room: 'Room 108' },
  { id: 't6', day: 3, time: '10:00 AM', title: 'CS3014 Applied HCI', room: 'Room 303' },
  { id: 't7', day: 4, time: '11:30 AM', title: 'CS3001 Computer Networks', room: 'Room 207' },
  { id: 't8', day: 4, time: '1:00 PM', title: 'MT2005 Probability and Statistics', room: 'Room 112' },
  { id: 't9', day: 5, time: '8:30 AM', title: 'EE3009 Comp. Architecture', room: 'Room 108' },
  { id: 't10', day: 5, time: '10:00 AM', title: 'CS3014 Applied HCI', room: 'Room 303' },
  { id: 't11', day: 5, time: '11:30 AM', title: 'CS3001 Computer Networks', room: 'Room 207' },
];

// Timetable editing by the University Head.
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const SLOT_TIMES = ['8:30 AM', '10:00 AM', '11:30 AM', '1:00 PM', '2:30 PM', '4:00 PM'];
export const ROOMS = ['Room 108', 'Room 112', 'Room 207', 'Room 214', 'Room 303', 'Lab 1', 'Lab 2'];
// Every class in this sample timetable belongs to section BCS-5E, so two classes at the same time is a student clash.
export function slotProblem(change: { id: string; day: number; time: string; room: string }, timetable: Slot[]): string | undefined {
  const others = timetable.filter((x) => x.id !== change.id && x.day === change.day && x.time === change.time);
  const room = others.find((x) => x.room === change.room);
  if (room) return `${change.room} is already used by ${room.title} on ${DAY_NAMES[change.day]} at ${change.time}. Choose another room or time.`;
  if (others.length) return `BCS-5E already has ${others[0].title} on ${DAY_NAMES[change.day]} at ${change.time}. Students can’t attend two classes at once.`;
  return undefined;
}

// One-off room changes that override the weekly timetable (shown on Home as the pinned banner).
export const ROOM_CHANGES = [{ date: 'Fri 4 Dec', title: 'CS3001 Computer Networks', room: 'Room 214' }];

// "Now" in the sample data is 9:20 AM on TODAY (Home shows CS3014 at 10:00 as "in 40 min").
export const toMinutes = (t: string) => { const m = /(\d{1,2}):(\d{2}) ?(AM|PM)?/.exec(t); return m ? ((+m[1] % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2] : 0; };
export const NOW_MINUTES = 9 * 60 + 20;

// Today's classes for the Home timeline, built from the live timetable, so the University Head's edits and room changes show up.
// Classes last 90 minutes (slots are 8:30, 10:00, 11:30 …).
export type TodayClass = Slot & { changed: boolean; status: 'done' | 'now' | 'later'; meta: string };
export function todayClasses(timetable: Slot[] = TIMETABLE): TodayClass[] {
  const date = dayLabel(TODAY);
  return timetable.filter((c) => c.day === TODAY.getDay())
    .sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
    .map((c) => {
      const moved = ROOM_CHANGES.find((r) => r.date === date && r.title === c.title);
      const room = moved?.room ?? c.room;
      const start = toMinutes(c.time);
      const status = start + 90 <= NOW_MINUTES ? 'done' : start <= NOW_MINUTES ? 'now' : 'later';
      const wait = start - NOW_MINUTES;
      const soon = wait < 60 ? `in ${wait} min` : wait % 60 ? `in ${Math.floor(wait / 60)} h ${wait % 60} min` : `in ${wait / 60} h`;
      const end = start + 90;
      const ends = `${((Math.floor(end / 60) + 11) % 12) + 1}:${String(end % 60).padStart(2, '0')} ${end >= 720 ? 'PM' : 'AM'}`;
      const meta = status === 'done' ? `${room} · Finished` : status === 'now' ? `${room} · Ends ${ends}` : `${room} · ${soon}`;
      return { ...c, room, changed: !!moved, status, meta };
    });
}

// Upcoming class sessions of one course (matched by code) over the next two weeks — classes already started today are left out.
export type Session = { date: string; time: string; title: string; room: string };
export function upcomingSessions(code: string, days = 14, timetable: Slot[] = TIMETABLE): Session[] {
  return Array.from({ length: days }, (_, i) => addDays(TODAY, i)).flatMap((d, i) =>
    timetable.filter((c) => c.day === d.getDay() && c.title.startsWith(`${code} `) && (i > 0 || toMinutes(c.time) > NOW_MINUTES)).map((c) => {
      const date = dayLabel(d);
      return { date, time: c.time, title: c.title, room: ROOM_CHANGES.find((r) => r.date === date && r.title === c.title)?.room ?? c.room };
    }));
}

// A class a teacher has cancelled. It stays on students' Home and Calendar with a "Cancelled" label.
export type Cancellation = Session & { id: string; courseId: string; reason: string; noteId: string; itemId: string };

/* ---------- Societies ---------- */
export type Society = { id: string; name: string; meta: string; members: number; about: string; lead: string; email: string; colour: string };
export const SOCIETIES: Society[] = [
  { id: 's1', name: 'Computing Society', meta: 'Workshops · Coding · Seminars', members: 312, colour: '#1E4FA0', lead: 'Hamza Tariq', email: 'computing.society@nu.edu.pk',
    about: 'Runs coding competitions, tech talks and hands-on workshops for every semester. New members are welcome at any time.' },
  { id: 's2', name: 'Arts & Culture Society', meta: 'Performances · Creative workshops', members: 188, colour: '#B54708', lead: 'Maryam Javed', email: 'arts.society@nu.edu.pk',
    about: 'Music nights, drama, photography walks and art workshops. No experience needed — just bring your ideas.' },
  { id: 's3', name: 'Sports Society', meta: 'Tournaments · Fitness', members: 240, colour: '#0F766E', lead: 'Bilal Khan', email: 'sports.society@nu.edu.pk',
    about: 'Futsal, cricket, badminton and table tennis tournaments between departments, plus weekly fitness sessions.' },
  { id: 's4', name: 'Literary Society', meta: 'Debates · Writing', members: 96, colour: '#6941C6', lead: 'Zara Ahmed', email: 'literary.society@nu.edu.pk',
    about: 'Debates, creative writing circles and the yearly campus magazine. Practice sessions every Wednesday.' },
];

/* ---------- Society recruitment ---------- */
// A recruitment round is open until its closing time; after that the Apply button is replaced by a "Closed" state.
export type Recruitment = { id: string; societyId: string; role: string; about: string; closes: string; seats: number };
export const RECRUITMENT: Recruitment[] = [
  { id: 'r1', societyId: 's1', role: 'Event volunteer', seats: 10, closes: 'Thu 10 Dec, 11:59 PM',
    about: 'Help run workshops and the coding competition: registration desk, guiding guests and setting up the labs.' },
  { id: 'r2', societyId: 's1', role: 'Graphic designer', seats: 2, closes: 'Mon 14 Dec, 11:59 PM',
    about: 'Design posters and social media posts for society events. Share a few samples of your work in your answer.' },
  { id: 'r3', societyId: 's2', role: 'Photographer', seats: 3, closes: 'Tue 1 Dec, 11:59 PM',
    about: 'Cover music nights and drama performances. Bring your own camera or phone.' },
  { id: 'r4', societyId: 's4', role: 'Debate team member', seats: 6, closes: 'Fri 11 Dec, 5:00 PM',
    about: 'Represent the university at inter-university debates. Practice every Wednesday at 4:00 PM.' },
];
export const HOURS_OPTIONS = ['1–2 hours a week', '3–5 hours a week', '6 or more hours a week'];
export type ApplicationStatus = 'pending' | 'accepted' | 'declined';
export type Application = {
  id: string; roundId: string; societyId: string; userId: string; name: string; rollNo: string;
  phone: string; why: string; hours: string; status: ApplicationStatus; at: string; reason?: string;
};
// Applications from other students, so the Event Admin has something to review.
export const APPLICATIONS: Application[] = [
  { id: 'a1', roundId: 'r1', societyId: 's1', userId: 'x1', name: 'Ali Raza', rollNo: '24F-0222', phone: '03001234567', hours: '3–5 hours a week', status: 'pending', at: 'Wed 2 Dec',
    why: 'I helped at the registration desk for last year’s coding competition and enjoy meeting new students. I am free on Friday afternoons.' },
  { id: 'a2', roundId: 'r2', societyId: 's1', userId: 'x2', name: 'Sana Iqbal', rollNo: '23F-0511', phone: '03214567890', hours: '1–2 hours a week', status: 'pending', at: 'Thu 3 Dec',
    why: 'I design posters for my department in Figma and Canva. Samples: behance.net/sanaiqbal. I can turn around a poster in two days.' },
  { id: 'a3', roundId: 'r1', societyId: 's1', userId: 'x3', name: 'Usman Tariq', rollNo: '25F-0109', phone: '03331112223', hours: '6 or more hours a week', status: 'accepted', at: 'Mon 30 Nov',
    why: 'First-year student keen to help with events and learn how they are organised.' },
];
// Pakistani mobile number: 11 digits starting with 03 (spaces and dashes are ignored).
export const cleanPhone = (v: string) => v.replace(/[\s-]/g, '');
export const checkPhone = (v: string) => (!cleanPhone(v) ? 'Enter your mobile number.' : /^03\d{9}$/.test(cleanPhone(v)) ? undefined : 'Enter an 11-digit mobile number starting with 03, e.g. 03001234567.');

/* ---------- Courses ---------- */
export type ItemType = 'assignment' | 'quiz' | 'material' | 'announcement';
export type ClassItem = { id: string; type: ItemType; title: string; details: string; due?: string; points?: number; duration?: number; questions?: number; link?: string; posted: string };
export type Course = { id: string; code: string; name: string; section: string; students: number; room: string; colour: string; items: ClassItem[] };

export const COURSES: Course[] = [
  { id: 'c1', code: 'CS3014', name: 'Applied HCI', section: 'BCS-5E', students: 48, room: 'Room 303', colour: '#1E4FA0', items: [
    { id: 'i1', type: 'announcement', title: 'Project viva schedule', details: 'Vivas will be held in the lab on Tue 8 Dec. Bring your design file and the app on a phone.', posted: 'Today, 9:00 AM' },
    { id: 'i2', type: 'assignment', title: 'Final project — Design and prototype', details: 'Submit one .zip with the report (.docx and .pdf).', due: 'Sun 6 Dec, 11:55 PM', points: 100, posted: 'Tue 24 Nov' },
    { id: 'i3', type: 'material', title: 'Lecture 12 — Visual design and colour', details: 'Slides and WCAG contrast checklist.', link: 'lecture12-visual-design.pdf', posted: 'Mon 30 Nov' },
    { id: 'i4', type: 'quiz', title: 'Quiz 4 — Golden Rules', details: '5 MCQs on Shneiderman’s Eight Golden Rules. One attempt.', due: 'Wed 9 Dec, 10:00 AM', points: 10, duration: 15, questions: 5, posted: 'Thu 3 Dec' },
    { id: 'i9', type: 'material', title: 'Lecture 10 — Usability testing', details: 'Think-aloud method, number of participants and SUS.', link: 'lecture10-usability-testing.pdf', posted: 'Wed 25 Nov' },
    { id: 'i8', type: 'material', title: 'Lecture 9 — Shneiderman’s Eight Golden Rules', details: 'Slides with an example for each rule.', link: 'lecture09-golden-rules.pdf', posted: 'Mon 23 Nov' },
  ] },
  { id: 'c2', code: 'CS3001', name: 'Computer Networks', section: 'BCS-5E', students: 50, room: 'Room 214', colour: '#0F766E', items: [
    { id: 'i5', type: 'announcement', title: 'Room change today', details: 'Today’s class is in Room 214 at 11:30 AM.', posted: 'Today, 8:00 AM' },
    { id: 'i6', type: 'quiz', title: 'Quiz 3 — Transport layer', details: 'Covers TCP and UDP. Moved to Wednesday. One attempt.', due: 'Wed 9 Dec, 3:00 PM', points: 10, duration: 20, questions: 5, posted: 'Tue 1 Dec' },
    { id: 'i7', type: 'assignment', title: 'Assignment 2 — Subnetting', details: 'Solve the 8 subnetting questions in the handout. Show your working.', due: 'Wed 2 Dec, 11:59 PM', points: 20, posted: 'Mon 23 Nov' },
    { id: 'i10', type: 'material', title: 'Lecture 8 — Transport layer: TCP and UDP', details: 'Slides on handshakes, reliability and ports.', link: 'lecture08-transport-layer.pdf', posted: 'Mon 30 Nov' },
    { id: 'i11', type: 'material', title: 'Lecture 6 — IPv4 addressing and subnetting', details: 'Slides and the worked subnetting examples.', link: 'lecture06-subnetting.pdf', posted: 'Mon 16 Nov' },
  ] },
];

/* ---------- Assignment submission ---------- */
// Accepted files and size limit, shown to students before they pick a file.
export const ACCEPTED_FILES = { extensions: ['pdf', 'docx', 'doc', 'zip'], label: 'PDF, Word or ZIP', maxBytes: 10 * 1024 * 1024 };
export type PickedFile = { name: string; size: number; mimeType?: string };
export type Submission = { itemId: string; courseId: string; file: PickedFile; note: string; at: string };
export const formatSize = (b: number) => (b >= 1024 * 1024 ? `${(b / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
// Returns a plain-language problem with the file, or undefined if it can be turned in.
export function checkFile(f: PickedFile): string | undefined {
  const ext = f.name.includes('.') ? f.name.split('.').pop()!.toLowerCase() : '';
  if (!ACCEPTED_FILES.extensions.includes(ext)) return `“${f.name}” can’t be turned in. Choose a ${ACCEPTED_FILES.label} file.`;
  if (f.size === 0) return 'This file is empty. Check you picked the right one.';
  if (f.size > ACCEPTED_FILES.maxBytes) return `This file is ${formatSize(f.size)}. The limit is ${formatSize(ACCEPTED_FILES.maxBytes)} — compress it or upload a smaller file.`;
}
// Due date has passed ("now" is 9:20 AM on TODAY).
export function isPastDue(due: string): boolean {
  const days = daysFromToday(due);
  if (days === null) return false;
  if (days !== 0) return days < 0;
  return toMinutes(due.split(', ')[1] ?? '11:59 PM') <= NOW_MINUTES;
}

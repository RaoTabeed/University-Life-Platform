import React, { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import {
  addDays, Application, APPLICATIONS, ApplicationStatus, Cancellation, ClassItem, Course, COURSES, dayLabel, EVENTS, isPastDue, Note, NOTIFICATIONS, parseDay, PickedFile, Prefs, Role, Session, Submission,
  DAY_NAMES, RECRUITMENT, Slot, slotProblem, SOCIETIES, TIMETABLE, TimeOption, TODAY, UniEvent, User, USERS,
} from '@/data/mock';
import { QUIZ_BANK } from '@/data/quizzes';

// Simulated network: every call waits a little, and fails when "Simulate no internet" is on (Profile).
const wait = (ms = 700) => new Promise((r) => setTimeout(r, ms));
export class OfflineError extends Error { constructor() { super('offline'); } }
export const isOffline = (e: unknown) => (e as Error)?.message === 'offline';
// Server error: plain words, says what to do, and that nothing was lost.
export const SERVER_ERROR = 'Something went wrong on our side — it’s not your connection. Nothing was saved. Try again in a minute.';

export type EventInput = {
  title: string; about: string; venue: string; capacity: number; audience: string; duration: string;
  options: TimeOption[]; chosen: number;
};

type AppState = {
  user: User | null;
  offline: boolean; setOffline: (v: boolean) => void;
  // App-wide test states, switched on from Profile → Developer options.
  serverDown: boolean; setServerDown: (v: boolean) => void;
  notifBlocked: boolean; setNotifBlocked: (v: boolean) => void;
  sessionNotice: boolean; expireSession: () => void; clearSessionNotice: () => void;
  guideSeen: Record<string, boolean>; markGuideSeen: () => void;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (u: Omit<User, 'id' | 'role'>) => Promise<User>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => void;
  events: UniEvent[]; registered: Record<string, { ticket: string; reminders: string[] }>;
  register: (id: string, reminders: string[]) => Promise<string>;
  cancelRegistration: (id: string) => void;
  saveEvent: (input: EventInput, submit: boolean, id?: string) => Promise<UniEvent>;
  decide: (id: string, decision: 'approved' | 'rejected', reason?: string) => Promise<void>;
  joined: string[]; setMembership: (societyId: string, member: boolean) => Promise<void>;
  notes: Note[]; markRead: (id: string) => void; markAllRead: () => void; unread: number;
  courses: Course[];
  addCourse: (c: Omit<Course, 'id' | 'items' | 'students' | 'colour'>) => Promise<Course>;
  addItem: (courseId: string, item: Omit<ClassItem, 'id' | 'posted'>) => Promise<void>;
  load: <T>(fn: () => T) => Promise<T>;
  // Saved notification preferences per user; missing = never saved (screen shows recommended settings).
  prefs: Record<string, Prefs>;
  savePrefs: (p: Prefs) => Promise<void>;
  restorePrefs: (p: Prefs | undefined) => void;
  // Teacher cancels one class session; students get one alert and a course announcement. Undo removes all three.
  cancellations: Cancellation[];
  cancelClass: (courseId: string, s: Session, reason: string) => Promise<Cancellation>;
  undoCancel: (x: Cancellation) => void;
  // Assignments: one submission per student per assignment ("userId:itemId"). Retrying never creates a duplicate.
  submissions: Record<string, Submission>;
  submitAssignment: (courseId: string, itemId: string, file: PickedFile, note: string, onProgress?: (pct: number) => void) => Promise<Submission>;
  unsubmit: (itemId: string) => Promise<void>;
  // Study with AI: a simulated request (fails offline) and study sessions the student accepted into Calendar.
  askStudy: <T>(fn: () => T) => Promise<T>;
  studySessions: StudySession[];
  saveStudySessions: (list: Omit<StudySession, 'id' | 'userId'>[]) => Promise<StudySession[]>;
  removeStudySessions: (ids: string[]) => void;
  // Recruitment applications. One per student per role; the society's Event Admin accepts or declines.
  applications: Application[];
  apply: (roundId: string, form: { phone: string; why: string; hours: string }) => Promise<Application>;
  withdrawApplication: (id: string) => Promise<void>;
  decideApplication: (id: string, status: ApplicationStatus, reason?: string) => Promise<void>;
  // Course quizzes: one attempt per student ("userId:itemId"); the timer runs from startedAt even if the student leaves.
  quizAttempts: Record<string, QuizAttempt>;
  startQuiz: (courseId: string, itemId: string) => Promise<void>;
  answerQuiz: (itemId: string, q: number, option: number) => void;
  submitQuiz: (itemId: string, timedOut?: boolean) => Promise<QuizAttempt>;
  // Timetable: the University Head moves a class slot; students and teachers get one alert. Undo puts it back.
  timetable: Slot[];
  updateSlot: (id: string, change: { day: number; time: string; room: string }) => Promise<SlotChange>;
  undoSlot: (x: SlotChange) => void;
};

export type SlotChange = { prev: Slot; noteIds: string[] };

export type QuizAttempt = { itemId: string; courseId: string; startedAt: number; answers: Record<number, number>; submittedAt?: string; score?: number; total?: number; timedOut?: boolean };

export type StudySession = { id: string; userId: string; courseId: string; date: string; time: string; minutes: number; title: string };

const Ctx = createContext<AppState | null>(null);
export const useApp = () => { const v = useContext(Ctx); if (!v) throw new Error('useApp outside provider'); return v; };

let seq = 0;
const newId = (p: string) => `${p}${Date.now()}${seq++}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(USERS);
  const [user, setUser] = useState<User | null>(null);
  const [offline, setOffline] = useState(false);
  const [serverDown, setServerDown] = useState(false);
  const [notifBlocked, setNotifBlocked] = useState(false);
  const [sessionNotice, setSessionNotice] = useState(false);
  const [guideSeen, setGuideSeen] = useState<Record<string, boolean>>({});
  const [events, setEvents] = useState<UniEvent[]>(EVENTS);
  const [registered, setRegistered] = useState<AppState['registered']>({});
  const [joined, setJoined] = useState<string[]>([]);
  const [allNotes, setNotes] = useState<Note[]>(NOTIFICATIONS);
  const [courses, setCourses] = useState<Course[]>(COURSES);
  const [prefs, setPrefs] = useState<Record<string, Prefs>>({});
  const [cancellations, setCancellations] = useState<Cancellation[]>([]);
  const [submissions, setSubmissions] = useState<Record<string, Submission>>({});
  const [allStudy, setStudy] = useState<StudySession[]>([]);
  const [applications, setApplications] = useState<Application[]>(APPLICATIONS);
  const [quizAttempts, setQuizAttempts] = useState<Record<string, QuizAttempt>>({});
  const [timetable, setTimetable] = useState<Slot[]>(TIMETABLE);

  const net = useCallback(async (ms?: number) => {
    await wait(ms);
    if (offline) throw new OfflineError();
    if (serverDown) throw new Error(SERVER_ERROR);
  }, [offline, serverDown]);
  const load = useCallback(async <T,>(fn: () => T) => { await net(600); return fn(); }, [net]);
  const notify = useCallback((n: Omit<Note, 'id' | 'time' | 'unread'>) => {
    const id = newId('n');
    setNotes((p) => [{ ...n, id, time: 'Just now', unread: true }, ...p]);
    return id;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await net(800);
    const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== password) throw new Error('Wrong email or password. Check both and try again.');
    setUser(u); return u;
  }, [users, net]);

  const signUp = useCallback(async (data: Omit<User, 'id' | 'role'>) => {
    await net(900);
    if (users.some((x) => x.email.toLowerCase() === data.email.toLowerCase())) throw new Error('An account with this email already exists. Sign in instead.');
    if (data.rollNo && users.some((x) => x.rollNo === data.rollNo)) throw new Error('This roll number already has an account. Sign in instead.');
    const u: User = { ...data, id: newId('u'), role: 'student' as Role };
    setUsers((p) => [...p, u]); setUser(u); return u;
  }, [users, net]);

  // Same answer whether or not the email exists, so the form can’t be used to find accounts.
  const resetPassword = useCallback(async (_email: string) => { await net(800); }, [net]);

  const signOut = useCallback(() => setUser(null), []);
  // Session expired: the user is signed out but keeps everything they saved; Sign in explains what happened.
  const expireSession = useCallback(() => { setSessionNotice(true); setUser(null); }, []);
  const clearSessionNotice = useCallback(() => setSessionNotice(false), []);
  const markGuideSeen = useCallback(() => { if (user) setGuideSeen((p) => ({ ...p, [user.id]: true })); }, [user]);

  const register = useCallback(async (id: string, reminders: string[]) => {
    await net(900);
    const ev = events.find((e) => e.id === id);
    if (!ev || ev.status !== 'approved') throw new Error('This event is no longer open for registration.');
    if (ev.seatsLeft <= 0) throw new Error('Sorry — the last seat was just taken.');
    const ticket = 'ULP-' + Math.floor(1000 + Math.random() * 9000);
    setRegistered((p) => ({ ...p, [id]: { ticket, reminders } }));
    setEvents((p) => p.map((e) => (e.id === id ? { ...e, seatsLeft: Math.max(0, e.seatsLeft - 1) } : e)));
    return ticket;
  }, [net, events]);
  const cancelRegistration = useCallback((id: string) => {
    setRegistered((p) => { const n = { ...p }; delete n[id]; return n; });
    setEvents((p) => p.map((e) => (e.id === id ? { ...e, seatsLeft: Math.min(e.capacity, e.seatsLeft + 1) } : e)));
  }, []);

  const saveEvent = useCallback(async (input: EventInput, submit: boolean, id?: string) => {
    await net(900);
    if (!user?.society) throw new Error('Only event admins can create events.');
    const pick = input.options[input.chosen];
    const day = pick ? parseDay(pick.date) : null;
    const base = id ? events.find((e) => e.id === id) : undefined;
    const ev: UniEvent = {
      id: base?.id ?? newId('e'), society: user.society,
      title: input.title, about: input.about, venue: input.venue, capacity: input.capacity, seatsLeft: input.capacity,
      audience: input.audience, duration: input.duration, options: input.options,
      date: pick?.date ?? 'Not set', time: pick?.time ?? '—', audienceClashes: pick?.clashes,
      deadline: day ? `${dayLabel(addDays(day, -1))}, 11:59 PM` : '—',
      status: submit ? 'pending' : 'draft',
      submittedBy: submit ? user.name : base?.submittedBy, submittedOn: submit ? dayLabel(TODAY) : base?.submittedOn,
      rejectReason: undefined,
    };
    setEvents((p) => (base ? p.map((e) => (e.id === ev.id ? ev : e)) : [ev, ...p]));
    if (submit) {
      notify({ role: 'head', category: 'Approvals', title: `New request: ${ev.title}`, body: `${ev.society} · ${ev.date}, ${ev.time}. ${ev.audienceClashes ?? 0} students have a clash.`, link: `/review/${ev.id}` });
      notify({ role: 'organiser', society: ev.society, category: 'Approvals', title: 'Sent for approval', body: `${ev.title} was sent to Student Affairs.`, link: `/event/${ev.id}` });
    }
    return ev;
  }, [net, user, events, notify]);

  const decide = useCallback(async (id: string, decision: 'approved' | 'rejected', reason?: string) => {
    await net(900);
    const ev = events.find((e) => e.id === id);
    if (!ev) throw new Error('This request was withdrawn.');
    setEvents((p) => p.map((e) => (e.id === id ? { ...e, status: decision, rejectReason: reason } : e)));
    if (decision === 'approved') {
      notify({ role: 'organiser', society: ev.society, category: 'Approvals', title: 'Event approved', body: `${ev.title} was approved by Student Affairs and is now open for registration.`, link: `/event/${id}` });
      notify({ role: 'student', category: 'Societies', title: `New event: ${ev.title}`, body: `${ev.society} · ${ev.date}, ${ev.time}. Register by ${ev.deadline.split(',')[0]}.`, link: `/event/${id}` });
    } else {
      notify({ role: 'organiser', society: ev.society, category: 'Approvals', title: 'Event not approved', body: `${ev.title}: ${reason}`, link: `/event/${id}` });
    }
  }, [net, events, notify]);

  const setMembership = useCallback(async (societyId: string, member: boolean) => {
    await net(600);
    setJoined((p) => (member ? (p.includes(societyId) ? p : [...p, societyId]) : p.filter((x) => x !== societyId)));
  }, [net]);

  // A note is shown to its role; society notes only to that society's admin.
  const notes = useMemo(() => allNotes.filter((n) => (n.role === 'all' || n.role === user?.role) && (!n.society || n.society === user?.society)), [allNotes, user]);
  const markRead = useCallback((id: string) => setNotes((p) => p.map((n) => (n.id === id ? { ...n, unread: false } : n))), []);
  const markAllRead = useCallback(() => {
    const visible = new Set(notes.map((n) => n.id));
    setNotes((p) => p.map((n) => (visible.has(n.id) ? { ...n, unread: false } : n)));
  }, [notes]);

  const addCourse = useCallback(async (c: Omit<Course, 'id' | 'items' | 'students' | 'colour'>) => {
    await net(800);
    const course: Course = { ...c, id: newId('c'), items: [], students: 0, colour: ['#6941C6', '#B54708', '#1E4FA0', '#0F766E'][courses.length % 4] };
    setCourses((p) => [...p, course]); return course;
  }, [net, courses.length]);
  const addItem = useCallback(async (courseId: string, item: Omit<ClassItem, 'id' | 'posted'>) => {
    await net(800);
    setCourses((p) => p.map((c) => (c.id === courseId ? { ...c, items: [{ ...item, id: newId('i'), posted: 'Just now' }, ...c.items] } : c)));
    const c = courses.find((x) => x.id === courseId);
    if (c) notify({ role: 'student', category: item.type === 'announcement' ? 'Academic' : 'Deadlines', title: `${c.code}: ${item.title}`, body: item.due ? `Due ${item.due}.` : item.details, link: `/course/${courseId}` });
  }, [net, courses, notify]);

  const savePrefs = useCallback(async (p: Prefs) => {
    await net(800);
    if (!user) throw new Error('Sign in again to save your preferences.');
    setPrefs((all) => ({ ...all, [user.id]: p }));
  }, [net, user]);
  // Undo: put back what was saved before (or nothing, if this was the first save). Local only, so it also works offline.
  const restorePrefs = useCallback((p: Prefs | undefined) => {
    if (!user) return;
    setPrefs((all) => { const n = { ...all }; if (p) n[user.id] = p; else delete n[user.id]; return n; });
  }, [user]);

  const cancelClass = useCallback(async (courseId: string, s: Session, reason: string) => {
    await net(900);
    const c = courses.find((x) => x.id === courseId);
    if (!c) throw new Error('This course no longer exists.');
    if (cancellations.some((x) => x.courseId === courseId && x.date === s.date && x.time === s.time)) throw new Error('This class is already cancelled.');
    const x: Cancellation = { ...s, id: newId('x'), courseId, reason, noteId: newId('n'), itemId: newId('i') };
    setCancellations((p) => [...p, x]);
    setCourses((p) => p.map((k) => (k.id === courseId ? { ...k, items: [{ id: x.itemId, type: 'announcement', title: `Class cancelled — ${s.date}, ${s.time}`, details: `No class in ${s.room}. Reason: ${reason}`, posted: 'Just now' }, ...k.items] } : k)));
    // Urgent class change: always one alert, even in summary mode or quiet hours.
    setNotes((p) => [{ id: x.noteId, role: 'student', category: 'Academic', title: `Class cancelled: ${s.title}`, body: `${s.date}, ${s.time} in ${s.room}. Reason: ${reason}`, time: 'Just now', unread: true, link: '/student/calendar' }, ...p]);
    return x;
  }, [net, courses, cancellations]);
  // Takes the record itself (not an id) because Undo runs from a toast after the form has closed, when this screen's state is stale.
  const undoCancel = useCallback((x: Cancellation) => {
    setCancellations((p) => p.filter((k) => k.id !== x.id));
    setCourses((p) => p.map((k) => (k.id === x.courseId ? { ...k, items: k.items.filter((i) => i.id !== x.itemId) } : k)));
    setNotes((p) => p.filter((n) => n.id !== x.noteId));
  }, []);

  const submitAssignment = useCallback(async (courseId: string, itemId: string, file: PickedFile, note: string, onProgress?: (pct: number) => void) => {
    if (!user) throw new Error('Sign in again to turn in your work.');
    const key = `${user.id}:${itemId}`;
    if (submissions[key]) throw new Error('You already turned this in.');
    const c = courses.find((x) => x.id === courseId);
    const item = c?.items.find((i) => i.id === itemId);
    if (!c || !item) throw new Error('This assignment was removed by your teacher.');
    if (item.due && isPastDue(item.due)) throw new Error('Submissions closed at the due time.');
    await net(300); // fails straight away when offline, before any upload starts
    for (const pct of [20, 45, 70, 90]) { onProgress?.(pct); await wait(220); }
    onProgress?.(100);
    const s: Submission = { itemId, courseId, file, note, at: `${dayLabel(TODAY)}, 9:20 AM` };
    setSubmissions((p) => (p[key] ? p : { ...p, [key]: s })); // idempotent: a repeated save keeps the first submission
    notify({ role: 'teacher', category: 'Classes', title: `${user.name} turned in work`, body: `${c.code} — ${item.title}: ${file.name}.`, link: `/course/${courseId}` });
    return s;
  }, [user, submissions, courses, net, notify]);
  const unsubmit = useCallback(async (itemId: string) => {
    await net(600);
    if (!user) return;
    setSubmissions((p) => { const n = { ...p }; delete n[`${user.id}:${itemId}`]; return n; });
  }, [net, user]);

  const askStudy = useCallback(async <T,>(fn: () => T) => { await net(1400); return fn(); }, [net]);
  const studySessions = useMemo(() => allStudy.filter((x) => x.userId === user?.id), [allStudy, user]);
  const saveStudySessions = useCallback(async (list: Omit<StudySession, 'id' | 'userId'>[]) => {
    if (!user) throw new Error('Sign in again to save your plan.');
    await net(900);
    const saved = list.map((x) => ({ ...x, id: newId('ss'), userId: user.id }));
    setStudy((p) => [...p, ...saved]);
    return saved;
  }, [net, user]);
  const removeStudySessions = useCallback((ids: string[]) => setStudy((p) => p.filter((x) => !ids.includes(x.id))), []);

  const apply = useCallback(async (roundId: string, form: { phone: string; why: string; hours: string }) => {
    if (!user) throw new Error('Sign in again to apply.');
    const round = RECRUITMENT.find((r) => r.id === roundId);
    if (!round) throw new Error('This role is no longer listed by the society.');
    if (isPastDue(round.closes)) throw new Error(`Applications for ${round.role} closed on ${round.closes}.`);
    if (applications.some((a) => a.roundId === roundId && a.userId === user.id)) throw new Error('You already applied for this role. Check its status on the society page.');
    await net(900);
    const a: Application = { id: newId('a'), roundId, societyId: round.societyId, userId: user.id, name: user.name, rollNo: user.rollNo ?? '', ...form, status: 'pending', at: dayLabel(TODAY) };
    setApplications((p) => (p.some((x) => x.roundId === roundId && x.userId === user.id) ? p : [a, ...p]));
    const society = SOCIETIES.find((x) => x.id === round.societyId)?.name;
    notify({ role: 'organiser', society, category: 'Societies', title: `New application: ${round.role}`, body: `${user.name} (${user.rollNo}) applied. Review it in Applications.`, link: '/applications' });
    return a;
  }, [user, applications, net, notify]);
  const withdrawApplication = useCallback(async (id: string) => {
    await net(600);
    setApplications((p) => p.filter((a) => a.id !== id));
  }, [net]);
  const decideApplication = useCallback(async (id: string, status: ApplicationStatus, reason?: string) => {
    await net(700);
    const a = applications.find((x) => x.id === id);
    setApplications((p) => p.map((x) => (x.id === id ? { ...x, status, reason: status === 'declined' ? reason : undefined } : x)));
    const round = RECRUITMENT.find((r) => r.id === a?.roundId);
    // Only the signed-in sample student receives alerts; other applicants are sample people.
    if (a && round && status !== 'pending' && USERS.some((u) => u.id === a.userId)) {
      notify({ role: 'student', category: 'Societies', title: status === 'accepted' ? `You’re in: ${round.role}` : `Application update: ${round.role}`,
        body: status === 'accepted' ? `${SOCIETIES.find((s) => s.id === round.societyId)?.name} accepted your application. They will contact you on ${a.phone}.` : `Not selected this time.${reason ? ` ${reason}` : ''}`,
        link: `/apply/${round.id}` });
    }
  }, [applications, net, notify]);

  const startQuiz = useCallback(async (courseId: string, itemId: string) => {
    if (!user) throw new Error('Sign in again to start the quiz.');
    const key = `${user.id}:${itemId}`;
    if (quizAttempts[key]) return; // already started: resume, never a second attempt
    const item = courses.find((c) => c.id === courseId)?.items.find((i) => i.id === itemId);
    if (!item) throw new Error('This quiz was removed by your teacher.');
    if (item.due && isPastDue(item.due)) throw new Error(`This quiz closed on ${item.due}.`);
    await net(600);
    setQuizAttempts((p) => (p[key] ? p : { ...p, [key]: { itemId, courseId, startedAt: Date.now(), answers: {} } }));
  }, [user, quizAttempts, courses, net]);
  const answerQuiz = useCallback((itemId: string, q: number, option: number) => {
    if (!user) return;
    const key = `${user.id}:${itemId}`;
    setQuizAttempts((p) => (p[key] && !p[key].submittedAt ? { ...p, [key]: { ...p[key], answers: { ...p[key].answers, [q]: option } } } : p));
  }, [user]);
  const submitQuiz = useCallback(async (itemId: string, timedOut = false) => {
    if (!user) throw new Error('Sign in again to submit.');
    const key = `${user.id}:${itemId}`;
    const a = quizAttempts[key];
    if (!a) throw new Error('Start the quiz first.');
    if (a.submittedAt) return a;
    await net(900);
    const bank = QUIZ_BANK[itemId] ?? [];
    const done: QuizAttempt = { ...a, submittedAt: `${dayLabel(TODAY)}, 9:20 AM`, total: bank.length, timedOut,
      score: bank.filter((q, i) => a.answers[i] === q.correct).length };
    setQuizAttempts((p) => (p[key]?.submittedAt ? p : { ...p, [key]: done })); // idempotent
    return done;
  }, [user, quizAttempts, net]);

  const updateSlot = useCallback(async (id: string, change: { day: number; time: string; room: string }) => {
    const prev = timetable.find((x) => x.id === id);
    if (!prev) throw new Error('This class is no longer in the timetable.');
    if (prev.day === change.day && prev.time === change.time && prev.room === change.room) throw new Error('Nothing changed.');
    const problem = slotProblem({ id, ...change }, timetable); // checked again here, never trusting the form alone
    if (problem) throw new Error(problem);
    await net(900);
    setTimetable((p) => p.map((x) => (x.id === id ? { ...x, ...change } : x)));
    const body = `${prev.title} moves from ${DAY_NAMES[prev.day]} ${prev.time}, ${prev.room} to ${DAY_NAMES[change.day]} ${change.time}, ${change.room}. Your calendar is updated.`;
    const noteIds = [
      notify({ role: 'student', category: 'Academic', title: 'Timetable changed', body, link: '/student/calendar' }),
      notify({ role: 'teacher', category: 'Classes', title: 'Your class was moved', body }),
    ];
    return { prev, noteIds };
  }, [timetable, net, notify]);
  const undoSlot = useCallback((x: SlotChange) => {
    setTimetable((p) => p.map((s) => (s.id === x.prev.id ? x.prev : s)));
    setNotes((p) => p.filter((n) => !x.noteIds.includes(n.id)));
  }, []);

  const value: AppState = {
    user, offline, setOffline, signIn, signUp, resetPassword, signOut,
    serverDown, setServerDown, notifBlocked, setNotifBlocked, sessionNotice, expireSession, clearSessionNotice, guideSeen, markGuideSeen,
    events, registered, register, cancelRegistration, saveEvent, decide,
    joined, setMembership,
    notes, markRead, markAllRead, unread: notes.filter((n) => n.unread).length,
    courses, addCourse, addItem, load,
    prefs, savePrefs, restorePrefs,
    cancellations, cancelClass, undoCancel,
    submissions, submitAssignment, unsubmit,
    askStudy, studySessions, saveStudySessions, removeStudySessions,
    applications, apply, withdrawApplication, decideApplication,
    quizAttempts, startQuiz, answerQuiz, submitQuiz,
    timetable, updateSlot, undoSlot,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// Small hook: runs a loader with loading / error / data states (used by every list screen).
// It reloads when the network test state changes (`load` changes), when `key` changes (e.g. a route id) and on retry().
// Each result remembers which request it answers, so "loading" is worked out rather than set inside the effect.
export function useLoader<T>(fn: () => T, key?: unknown) {
  const { load } = useApp();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ load: unknown; key: unknown; attempt: number; error: boolean; data: T | null } | null>(null);
  React.useEffect(() => {
    let live = true;
    load(fn)
      .then((data) => { if (live) setResult({ load, key, attempt, error: false, data }); })
      .catch(() => { if (live) setResult({ load, key, attempt, error: true, data: null }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, key, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const loading = !result || result.load !== load || result.key !== key || result.attempt !== attempt;
  return { loading, error: !loading && result.error, data: loading ? null : result.data, retry };
}

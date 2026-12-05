/* ---------- Study with AI ----------
 * No live AI is connected in this prototype. Every answer, summary and practice question below is a
 * pre-written SAMPLE, built only from the course materials listed here, and the screen labels it as a sample.
 * Answers are matched to questions by keywords; anything the materials don't cover is shown as "Uncertain".
 */
import { addDays, dayLabel, daysFromToday, parseDay, Slot, TIMETABLE, TODAY, toMinutes } from './mock';

export type Source = { id: string; itemId: string; courseId: string; short: string; topic: string; title: string; ref: string; text: string };
export type Topic = { keywords: string[]; answer: string; sources: { id: string; ref: string }[] };
export type QuizQ = { q: string; options: string[]; correct: number; why: string; ref: string };
export type StudyPack = { suggestions: string[]; topics: Topic[]; summaries: Record<string, string[]>; quizzes: Record<string, QuizQ[]> };

export const SOURCES: Source[] = [
  { id: 'hci-l9', topic: 'Golden Rules', itemId: 'i8', courseId: 'c1', short: 'Lecture 9', title: 'Lecture 9 — Shneiderman’s Eight Golden Rules', ref: 'Slides 4–12',
    text: '1. Strive for consistency.\n2. Seek universal usability.\n3. Offer informative feedback.\n4. Design dialogs to yield closure.\n5. Prevent errors.\n6. Permit easy reversal of actions.\n7. Keep users in control.\n8. Reduce short-term memory load.\n\nSlide 9: Prevent errors — grey out actions that are not yet valid and check input as the user types.\nSlide 10: Easy reversal — offer Undo so users can explore without fear.' },
  { id: 'hci-l10', topic: 'Usability testing', itemId: 'i9', courseId: 'c1', short: 'Lecture 10', title: 'Lecture 10 — Usability testing', ref: 'Slides 3–15',
    text: 'Think-aloud: participants say what they are thinking while they do realistic tasks. The facilitator does not help.\n\nAbout five users find most problems in one round. Test, fix, then test again.\n\nMeasure task success, time on task and errors. The System Usability Scale (SUS) gives a score out of 100; 68 is about average.' },
  { id: 'hci-l12', topic: 'Visual design', itemId: 'i3', courseId: 'c1', short: 'Lecture 12', title: 'Lecture 12 — Visual design and colour', ref: 'Slides 6–18',
    text: 'Body text needs a contrast ratio of at least 4.5:1 (WCAG AA). Large text and UI parts such as icons and borders need 3:1.\n\nNever use colour as the only signal — add an icon or words.\n\nBuild hierarchy with size, weight and spacing before colour. Keep touch targets at least 48 dp.' },
  { id: 'net-l8', topic: 'TCP and UDP', itemId: 'i10', courseId: 'c2', short: 'Lecture 8', title: 'Lecture 8 — Transport layer: TCP and UDP', ref: 'Slides 5–20',
    text: 'TCP is connection-oriented. A three-way handshake (SYN, SYN-ACK, ACK) sets up the connection. Acknowledgements and retransmission make delivery reliable and in order.\n\nUDP is connectionless: no handshake, no delivery guarantee, lower overhead. Used for DNS, live streaming and games.\n\nPort numbers identify the application process (e.g. HTTPS 443, DNS 53).' },
  { id: 'net-l6', topic: 'Subnetting', itemId: 'i11', courseId: 'c2', short: 'Lecture 6', title: 'Lecture 6 — IPv4 addressing and subnetting', ref: 'Slides 8–22',
    text: 'A /24 mask (255.255.255.0) leaves 8 host bits.\n\nUsable hosts = 2^h − 2, because the network and broadcast addresses are reserved. Borrowing n host bits makes 2^n subnets.\n\nWorked example: 192.168.10.0/26 borrows 2 bits → 4 subnets of 62 usable hosts each (.0, .64, .128, .192).' },
];

export const STUDY: Record<string, StudyPack> = {
  c1: {
    suggestions: ['What are the Eight Golden Rules?', 'Error prevention vs easy reversal?', 'What contrast does body text need?', 'How many users for a usability test?'],
    topics: [
      { keywords: ['golden', 'shneiderman', 'eight rules', '8 rules', 'rules'],
        answer: 'Shneiderman’s Eight Golden Rules are: strive for consistency; seek universal usability; offer informative feedback; design dialogs to yield closure; prevent errors; permit easy reversal of actions; keep users in control; and reduce short-term memory load. Quiz 4 covers these — learn each one with an example from an app you use.',
        sources: [{ id: 'hci-l9', ref: 'Slides 4–12' }] },
      { keywords: ['prevent', 'reversal', 'reverse', 'undo', 'mistake', 'error'],
        answer: 'Error prevention stops the mistake happening — for example, greying out Submit until a form is valid. Easy reversal lets people recover after it happens — for example, an Undo button after deleting. Good designs use both: prevent what you can, and make the rest reversible.',
        sources: [{ id: 'hci-l9', ref: 'Slides 9–10' }] },
      { keywords: ['feedback', 'closure', 'consisten', 'memory', 'control'],
        answer: 'Informative feedback means every action gets a visible response, such as a toast after saving. Closure means a task has a clear end, such as a confirmation screen. Consistency keeps the same words and layouts everywhere, and reducing memory load means showing options instead of making people remember them.',
        sources: [{ id: 'hci-l9', ref: 'Slides 4–12' }] },
      { keywords: ['contrast', 'wcag', '4.5', 'colour', 'color', 'accessib', 'hierarchy'],
        answer: 'Body text needs a contrast ratio of at least 4.5:1 to meet WCAG AA. Large text and UI parts such as icons and borders need 3:1. Colour should never be the only signal, so add an icon or words as well.',
        sources: [{ id: 'hci-l12', ref: 'Slides 6–11' }] },
      { keywords: ['touch', 'target', '48', 'tap', 'button size'],
        answer: 'Touch targets should be at least 48 dp so people can tap them easily, even one-handed. Leave space between targets so they aren’t pressed by mistake.',
        sources: [{ id: 'hci-l12', ref: 'Slide 18' }] },
      { keywords: ['think aloud', 'think-aloud', 'usability test', 'testing', 'participant', 'how many users', 'five users', '5 users', 'users for'],
        answer: 'In a think-aloud test, participants say what they are thinking while they do realistic tasks, and the facilitator does not help. About five users find most problems in one round, so test, fix the problems, then test again with new users.',
        sources: [{ id: 'hci-l10', ref: 'Slides 3–9' }] },
      { keywords: ['sus', 'usability scale', 'satisfaction', 'task success', 'time on task', 'measure'],
        answer: 'Measure task success, time on task and the number of errors. The System Usability Scale (SUS) gives a satisfaction score out of 100, where about 68 is average.',
        sources: [{ id: 'hci-l10', ref: 'Slides 10–15' }] },
    ],
    summaries: {
      'hci-l9': ['Eight rules for designing interfaces people can use well.', 'Consistency, universal usability, informative feedback and closure help people understand what is happening.', 'Prevent errors first; when they happen, make actions easy to reverse (Undo).', 'Keep users in control and don’t make them remember things — show the options.'],
      'hci-l10': ['Think-aloud: participants talk through realistic tasks; the facilitator stays quiet.', 'About five users find most problems — test, fix, test again.', 'Measure task success, time on task and errors.', 'SUS gives a satisfaction score out of 100; 68 is about average.'],
      'hci-l12': ['Body text needs 4.5:1 contrast; large text and UI parts need 3:1 (WCAG AA).', 'Colour is never the only signal — add an icon or words.', 'Build hierarchy with size, weight and spacing before colour.', 'Touch targets should be at least 48 dp.'],
    },
    quizzes: {
      'hci-l9': [
        { q: 'A form greys out Submit until every field is valid. Which rule is this?', options: ['Prevent errors', 'Permit easy reversal', 'Offer informative feedback'], correct: 0, why: 'It stops the mistake before it happens, which is error prevention.', ref: 'Slide 9' },
        { q: 'An email app shows “Message deleted — Undo”. Which rule does Undo support?', options: ['Strive for consistency', 'Permit easy reversal of actions', 'Reduce short-term memory load'], correct: 1, why: 'Undo lets people recover from an action, so they can explore without fear.', ref: 'Slide 10' },
        { q: 'How many golden rules did Shneiderman propose?', options: ['Five', 'Eight', 'Ten'], correct: 1, why: 'There are eight rules. Ten is the number of Nielsen’s heuristics, a different list.', ref: 'Slide 4' },
      ],
      'hci-l10': [
        { q: 'In a think-aloud test, what should the facilitator do when a participant gets stuck?', options: ['Show them the answer', 'Stay quiet and take notes', 'End the session'], correct: 1, why: 'Helping hides the real problem. Note it, and only step in if the participant is completely blocked.', ref: 'Slide 4' },
        { q: 'About how many users find most problems in one round of testing?', options: ['Two', 'Five', 'Twenty'], correct: 1, why: 'Around five users find most problems; it is better to run several small rounds.', ref: 'Slide 8' },
        { q: 'What is an average SUS score?', options: ['About 50', 'About 68', 'About 90'], correct: 1, why: 'A SUS score of about 68 is average. Above 80 is good.', ref: 'Slide 14' },
      ],
      'hci-l12': [
        { q: 'What contrast ratio does normal body text need for WCAG AA?', options: ['3:1', '4.5:1', '7:1'], correct: 1, why: '4.5:1 for body text. 3:1 is for large text and UI parts; 7:1 is the stricter AAA level.', ref: 'Slide 7' },
        { q: 'A form shows errors only by turning the field border red. What is wrong?', options: ['Nothing', 'Colour is the only signal', 'The border is too thick'], correct: 1, why: 'Colour-blind users may miss it. Add an icon and an error message in words.', ref: 'Slide 11' },
        { q: 'What is the minimum touch target size used in this course?', options: ['32 dp', '40 dp', '48 dp'], correct: 2, why: '48 dp, so targets are easy to tap one-handed.', ref: 'Slide 18' },
      ],
    },
  },
  c2: {
    suggestions: ['How is TCP different from UDP?', 'What is the three-way handshake?', 'How many hosts in a /26 subnet?', 'What does a port number do?'],
    topics: [
      { keywords: ['tcp', 'udp', 'difference', 'reliable', 'connectionless'],
        answer: 'TCP is connection-oriented: it sets up a connection first and uses acknowledgements and retransmission, so data arrives reliably and in order. UDP is connectionless: no setup and no delivery guarantee, but less overhead — which suits DNS, live streaming and games.',
        sources: [{ id: 'net-l8', ref: 'Slides 5–14' }] },
      { keywords: ['handshake', 'syn', 'ack', 'connection setup'],
        answer: 'TCP opens a connection with a three-way handshake: the client sends SYN, the server replies SYN-ACK, and the client answers ACK. Only then does data flow.',
        sources: [{ id: 'net-l8', ref: 'Slides 8–10' }] },
      { keywords: ['port', '443', '53'],
        answer: 'A port number identifies which application process on a host the data is for. For example, HTTPS uses port 443 and DNS uses port 53.',
        sources: [{ id: 'net-l8', ref: 'Slides 18–20' }] },
      { keywords: ['subnet', 'host', 'usable', '/2', 'mask', 'broadcast', 'ipv4'],
        answer: 'Usable hosts = 2^h − 2, where h is the number of host bits; the network and broadcast addresses are reserved. A /26 leaves 6 host bits, so 2^6 − 2 = 62 usable hosts. Borrowing 2 bits from a /24 gives 4 subnets: .0, .64, .128 and .192.',
        sources: [{ id: 'net-l6', ref: 'Slides 8–22' }] },
    ],
    summaries: {
      'net-l8': ['TCP: connection-oriented, three-way handshake (SYN, SYN-ACK, ACK).', 'TCP delivers reliably and in order using acknowledgements and retransmission.', 'UDP: connectionless, no guarantee, lower overhead — DNS, streaming, games.', 'Port numbers identify the application process (HTTPS 443, DNS 53).'],
      'net-l6': ['A /24 mask leaves 8 host bits.', 'Usable hosts = 2^h − 2 (network and broadcast are reserved).', 'Borrowing n bits makes 2^n subnets.', 'Example: /26 → 4 subnets of 62 usable hosts.'],
    },
    quizzes: {
      'net-l8': [
        { q: 'Which protocol uses a three-way handshake?', options: ['UDP', 'TCP', 'Both'], correct: 1, why: 'Only TCP sets up a connection (SYN, SYN-ACK, ACK). UDP sends straight away.', ref: 'Slide 8' },
        { q: 'Which is a better fit for a live video call?', options: ['TCP, because it retransmits', 'UDP, because late data is useless'], correct: 1, why: 'Retransmitted video frames arrive too late to show, so UDP’s low overhead wins.', ref: 'Slide 13' },
        { q: 'What does a port number identify?', options: ['The computer', 'The application process', 'The network'], correct: 1, why: 'The IP address finds the host; the port finds the process on it.', ref: 'Slide 18' },
      ],
      'net-l6': [
        { q: 'How many usable hosts does a /26 subnet have?', options: ['64', '62', '30'], correct: 1, why: '6 host bits: 2^6 − 2 = 62. Two addresses are reserved.', ref: 'Slide 15' },
        { q: 'Why subtract 2 when counting usable hosts?', options: ['For the router and switch', 'For the network and broadcast addresses'], correct: 1, why: 'The first address names the network and the last is broadcast.', ref: 'Slide 10' },
        { q: 'Borrowing 3 bits from a /24 makes how many subnets?', options: ['6', '8', '3'], correct: 1, why: '2^3 = 8 subnets.', ref: 'Slide 12' },
      ],
    },
  },
};

export const sourcesFor = (courseId: string) => SOURCES.filter((s) => s.courseId === courseId);
export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);

export type Answer =
  | { kind: 'answer'; text: string; sources: { id: string; ref: string }[] }
  | { kind: 'unsupported'; missing?: string[] } // missing = materials that cover it but aren't selected
  | { kind: 'declined' };

// Assessed work isn't done for the student (practice and explanation only).
const ASSESSED = /\b(do|write|solve|complete|finish|make)\b.{0,12}\b(my|the|this)\b.{0,12}\b(assignment|project|report|quiz|homework)|\banswers?\b.{0,10}\b(to|for|of)\b.{0,10}\b(quiz|assignment)/i;

export function answerQuestion(courseId: string, question: string, selected: string[]): Answer {
  const q = question.toLowerCase();
  if (ASSESSED.test(q)) return { kind: 'declined' };
  const pack = STUDY[courseId];
  if (!pack) return { kind: 'unsupported' };
  const best = pack.topics
    .map((t) => ({ t, score: t.keywords.filter((k) => q.includes(k)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.t;
  if (!best) return { kind: 'unsupported' };
  const usable = best.sources.filter((s) => selected.includes(s.id));
  if (usable.length === 0) return { kind: 'unsupported', missing: best.sources.map((s) => s.id) };
  return { kind: 'answer', text: best.answer, sources: usable };
}

/* ---------- Study plan: suggest sessions outside classes and other commitments ---------- */
export type Busy = { date: string; start: number; end: number; title: string };
export type DraftSession = { key: string; date: string; time: string; minutes: number; title: string };
export const PLAN_TIMES = ['8:00 AM', '10:00 AM', '11:30 AM', '1:00 PM', '2:30 PM', '4:00 PM', '6:00 PM', '8:00 PM', '9:30 PM'];
export const PLAN_LENGTHS = ['30 min', '45 min', '60 min'];
const CLASS_MINUTES = 90;

export function classesOn(date: string, cancelled: { date: string; time: string; title: string }[] = [], timetable: Slot[] = TIMETABLE): Busy[] {
  const d = parseDay(date);
  if (!d) return [];
  return timetable.filter((c) => c.day === d.getDay() && !cancelled.some((x) => x.date === date && x.time === c.time && x.title === c.title))
    .map((c) => ({ date, start: toMinutes(c.time), end: toMinutes(c.time) + CLASS_MINUTES, title: `${c.title}, ${c.time}` }));
}
export function findClash(date: string, time: string, minutes: number, busy: Busy[]): Busy | undefined {
  const start = toMinutes(time);
  return busy.find((b) => b.date === date && start < b.end && b.start < start + minutes);
}

// Up to three sessions on the days before the due time, preferring late afternoon and never clashing.
export function suggestPlan(due: string | undefined, minutes: number, steps: string[], busy: Busy[]): DraftSession[] {
  const dueDays = due ? daysFromToday(due) ?? 3 : 3;
  const dueMin = due ? toMinutes(due.split(', ')[1] ?? '') : 0;
  const lastDay = Math.max(1, Math.min(4, due && dueMin < 18 * 60 ? dueDays - 1 : dueDays));
  const days = Array.from({ length: lastDay }, (_, i) => dayLabel(addDays(TODAY, i + 1)));
  const prefer = ['4:00 PM', '6:00 PM', '8:00 PM', '2:30 PM'];
  const out: DraftSession[] = [];
  const taken: Busy[] = [...busy];
  for (let round = 0; round < 2 && out.length < 3; round++) {
    for (const date of days) {
      if (out.length >= 3) break;
      const time = prefer.find((t) => !findClash(date, t, minutes, taken));
      if (!time) continue;
      out.push({ key: `${date}-${time}`, date, time, minutes, title: '' });
      taken.push({ date, start: toMinutes(time), end: toMinutes(time) + minutes, title: 'study' });
    }
  }
  out.sort((a, b) => (daysFromToday(a.date)! - daysFromToday(b.date)!) || toMinutes(a.time) - toMinutes(b.time));
  return out.map((s, i) => ({ ...s, title: steps[Math.min(i, steps.length - 1)] }));
}

/* ---------- Course quizzes ----------
 * Question banks for the quizzes posted in the mock courses. A quiz a teacher creates in the app has no
 * questions yet, so the quiz screen says so instead of showing an empty attempt.
 */
import type { QuizQ } from './study';

export const QUIZ_BANK: Record<string, QuizQ[]> = {
  i4: [
    { q: 'Which rule says the same words, colours and layouts should be used throughout an app?', options: ['Strive for consistency', 'Keep users in control', 'Offer informative feedback', 'Prevent errors'], correct: 0, why: 'Consistency lets people reuse what they already learned.', ref: 'Lecture 9, Slide 4' },
    { q: 'A “Saved” toast after tapping Save is an example of…', options: ['Easy reversal of actions', 'Informative feedback', 'Universal usability', 'Reducing memory load'], correct: 1, why: 'Every action gets a visible response, so the user knows it worked.', ref: 'Lecture 9, Slide 6' },
    { q: 'A checkout ends with “Order placed — receipt sent to your email”. Which rule is this?', options: ['Design dialogs to yield closure', 'Prevent errors', 'Strive for consistency', 'Keep users in control'], correct: 0, why: 'A clear end to a sequence tells users the task is complete.', ref: 'Lecture 9, Slide 7' },
    { q: 'Showing recent searches instead of making users retype them supports…', options: ['Easy reversal', 'Universal usability', 'Reducing short-term memory load', 'Informative feedback'], correct: 2, why: 'Recognising an option is easier than recalling it.', ref: 'Lecture 9, Slide 12' },
    { q: 'Which design best follows “Prevent errors”?', options: ['A red message after submitting a wrong date', 'A date picker that only allows valid dates', 'An Undo button after deleting', 'A help page about dates'], correct: 1, why: 'The picker stops the mistake before it can happen.', ref: 'Lecture 9, Slide 9' },
  ],
  i6: [
    { q: 'Which protocol guarantees in-order, reliable delivery?', options: ['UDP', 'TCP', 'IP', 'DNS'], correct: 1, why: 'TCP uses acknowledgements, sequence numbers and retransmission.', ref: 'Lecture 8, Slide 11' },
    { q: 'What is the correct order of the TCP handshake?', options: ['ACK, SYN, SYN-ACK', 'SYN, ACK, SYN-ACK', 'SYN, SYN-ACK, ACK', 'SYN-ACK, SYN, ACK'], correct: 2, why: 'Client SYN, server SYN-ACK, client ACK.', ref: 'Lecture 8, Slide 8' },
    { q: 'Which application usually runs over UDP?', options: ['Downloading a file', 'Sending email', 'DNS lookups', 'Loading a web page over HTTPS'], correct: 2, why: 'DNS queries are small and fast; a lost one is simply sent again.', ref: 'Lecture 8, Slide 14' },
    { q: 'What does a port number identify?', options: ['The network', 'The host', 'The application process on a host', 'The router'], correct: 2, why: 'IP finds the host; the port finds the process.', ref: 'Lecture 8, Slide 18' },
    { q: 'Which statement about UDP is true?', options: ['It sets up a connection first', 'It has lower overhead than TCP', 'It retransmits lost packets', 'It guarantees order'], correct: 1, why: 'UDP skips setup, acknowledgements and ordering, so it is lighter.', ref: 'Lecture 8, Slide 13' },
  ],
};

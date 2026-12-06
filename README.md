# University Life Platform

One mobile app for campus life: classes, deadlines, course materials, society events and approvals, with a home screen for
each role (student, society event admin, teacher and university head).

Built with **React Native**, **Expo SDK 58**, **Expo Router** and **TypeScript**.

> **Front end with sample data.** The app has no back end yet. It runs on sample data (`src/data/`) and keeps changes in
> memory, so everything resets when the app restarts. Network calls are simulated with short delays, so loading, offline and
> server-error states behave as they would against a real API.

## Download the Android app

**[Download the APK (v1.0.0, 52 MB)](https://github.com/RaoTabeed/University-Life-Platform/releases/download/v1.0.0/University-Life-Platform-v1.0.0.apk)** or see [all releases](https://github.com/RaoTabeed/University-Life-Platform/releases).

1. Open the link on an Android phone (Android 7.0 or later) and download the file.
2. Open the downloaded file. If Android asks, allow installing apps from this source.
3. Sign in with one of the [sample accounts](#sample-accounts).

## Features

**Students**
- **Home:** today's classes on a timeline, with room changes and cancelled classes pinned on top, plus the next deadline.
- **Calendar:** classes, deadlines, registered events and study sessions for the next two weeks.
- **Courses:** course stream, notes reader, assignment submission (file checks, upload progress, unsubmit) and timed quizzes with feedback.
- **Study with AI:** ask questions about a course, summarize, quiz yourself and plan study time. Answers are labelled samples with links to their sources.
- **Societies:** society profiles, join or leave, upcoming events and recruitment applications.
- **Events:** a clash check against your timetable before you register, a confirmation sheet with reminders, and a ticket.

**Society event admins**
- 3-step Create event wizard: details, choose a time using clash counts, review and send for approval. Drafts are saved.
- Review recruitment applications: accept, or decline with an optional reason.

**Teachers**
- Create assignments, quizzes, notes and announcements; add courses.
- Cancel a class: students get one alert and a course announcement, with Undo.

**University head**
- Approve or reject events (a rejection needs a reason), with suggested alternative times.
- Edit the weekly timetable, with room and section clash checks. Students and teachers are told straight away.

**Everyone**
- Notifications, search, notification preferences (categories, daily or weekly summary, quiet hours), help and a first-time guide.

## Getting started

Requirements: **Node.js 20+**, and **Expo Go** on an Android or iOS phone.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (phone and computer on the same Wi-Fi). If the network blocks it, run `npx expo start --tunnel`.
To run it in a browser instead: `npx expo start --web`.

### Build an Android APK

```bash
npx eas-cli@latest build -p android --profile preview
```

This needs a free Expo account.

## Sample accounts

| Role | Email | Password |
|---|---|---|
| Student | areeba@nu.edu.pk | student123 |
| Society event admin | hamza@nu.edu.pk | admin1234 |
| University head | head@nu.edu.pk | head1234 |
| Teacher | teacher@nu.edu.pk | teacher123 |

Only students can create an account. Each account sees a short first-time guide after its first sign-in.

## App states

Every screen handles loading, empty and error states, and every form validates inline with a message that says how to fix
the problem. Risky actions ask for confirmation, and reversible ones offer Undo.

**Profile → Developer options** switches on app-wide conditions that sample data can't produce:

| Option | Effect |
|---|---|
| Simulate no internet | Every screen shows its offline state; forms keep what was typed. |
| Simulate server error | Loading and saving fail with a plain explanation. |
| Simulate blocked notifications | Notification preferences explains the problem and links to phone settings. |
| End my session | Signs out as if the session expired. Nothing saved is lost. |

## Project structure

```
src/
  app/          one file per screen (Expo Router); student/, organiser/, head/ and teacher/ hold each role's tabs
  components/   ui.tsx (shared UI components), Icon.tsx (SVG icons), TabBar.tsx, Toast.tsx, screens.tsx (shared screens)
  data/         mock.ts (sample users, courses, timetable, events, societies), study.ts (Study with AI), quizzes.ts
  store/app.tsx app state and the simulated network
  theme.ts      design tokens: colours, type, spacing, radius
```

Routes are guarded per role in `src/app/_layout.tsx`.

## Team
- Shaaf Ahmad (24F-0813): design system, Home and Event screens, report
- Muhammad Tabeed (24F-0503): society, workspace and admin screens, prototype
- Muhammad Sumair Akram (24F-0768): app development, deployment, demo video

## Development

```bash
npx tsc --noEmit   # type check
npx expo lint      # lint
```

## Credits

- Font: [Inter](https://fonts.google.com/specimen/Inter) (SIL Open Font License).
- Icons: custom SVG paths in `src/components/Icon.tsx`.

import { useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Card, Dialog, EmptyState, RadioRow, Row, Section, Skeleton, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { daysFromToday, isPastDue } from '@/data/mock';
import { QUIZ_BANK } from '@/data/quizzes';
import { colors, font, radius, space, TOUCH } from '@/theme';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const inDays = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

// Course quiz: a timed attempt with feedback.
// States: loading, not found, no questions yet, closed (missed), intro (one attempt, confirm start), in progress (timer, saved answers,
// leave and resume), last minute warning, time up (auto-submit), submit confirm (unanswered count), submit error (answers kept), result with feedback.
export default function QuizScreen() {
  const { id, course } = useLocalSearchParams<{ id: string; course?: string }>();
  const { courses, user, quizAttempts, startQuiz, answerQuiz, submitQuiz, offline } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);

  const c = courses.find((x) => x.id === course) ?? courses.find((x) => x.items.some((i) => i.id === id));
  const item = c?.items.find((i) => i.id === id && i.type === 'quiz');
  const bank = QUIZ_BANK[id] ?? [];
  const attempt = user ? quizAttempts[`${user.id}:${id}`] : undefined;
  const done = !!attempt?.submittedAt;
  const closed = !!item?.due && isPastDue(item.due);
  const limit = (item?.duration ?? 15) * 60;

  const [now, setNow] = useState(() => Date.now());
  const [q, setQ] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirmStart, setConfirmStart] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [leave, setLeave] = useState(false);
  const autoSent = useRef(false);
  const running = !!attempt && !done;
  const left = attempt ? Math.min(limit, Math.max(0, limit - Math.floor((now - attempt.startedAt) / 1000))) : limit;
  const answered = attempt ? Object.keys(attempt.answers).length : 0;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  const submit = async (timedOut = false) => {
    setConfirmSubmit(false); setBusy(true); setErr('');
    try {
      const r = await submitQuiz(id, timedOut);
      toast({ text: timedOut ? `Time’s up — your answers were submitted. ${r.score} of ${r.total} correct.` : `Quiz submitted — ${r.score} of ${r.total} correct` , tone: timedOut ? 'info' : 'success' });
    } catch (e) {
      autoSent.current = false;
      setErr(isOffline(e) ? 'No internet connection. Your quiz was not submitted. Your answers are saved on this phone — tap Submit quiz to try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };
  // Time up: submit what the student has, once.
  useEffect(() => {
    if (!running || left > 0 || autoSent.current) return;
    autoSent.current = true;
    const t = setTimeout(() => { submit(true); }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, left]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (running) { setLeave(true); return true; } return false; });
    return () => sub.remove();
  }, [running]);

  const shell = (body: React.ReactNode) => (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><TopBar title="Quiz" back actions={false} /><View style={{ padding: space.l, gap: space.m }}>{body}</View></SafeAreaView>
  );
  if (loading) return shell(<Skeleton lines={2} message="Loading quiz…" />);
  if (!c || !item) return shell(<EmptyState icon="quiz" title="Quiz not found" body="Your teacher may have removed it." actionLabel="Back" onAction={() => router.back()} />);
  if (bank.length === 0) {
    return shell(<>
      <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
      <T kind="h1">{item.title}</T>
      <EmptyState icon="quiz" title="Questions not added yet" body={`${item.title} is due ${item.due}. Your teacher will open it in class or share the questions before then.`} actionLabel="Back to course" onAction={() => router.back()} />
    </>);
  }

  const start = async () => {
    setConfirmStart(false); setBusy(true); setErr('');
    try { await startQuiz(c.id, item.id); setQ(0); }
    catch (e) { setErr(isOffline(e) ? 'No internet connection. The quiz didn’t start and your attempt wasn’t used — try again.' : (e as Error).message); }
    finally { setBusy(false); }
  };

  /* ----- Result with feedback ----- */
  if (done && attempt) {
    const pts = Math.round(((attempt.score ?? 0) / bank.length) * (item.points ?? bank.length));
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar title="Quiz" back actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }}>
          <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
          <T kind="h1">{item.title}</T>
          <Card style={{ alignItems: 'center', gap: 4, paddingVertical: space.xl }} accessibilityLabel={`Score: ${attempt.score} of ${bank.length} correct, ${pts} of ${item.points} points`}>
            <T kind="overline" color={colors.textSecondary}>YOUR SCORE</T>
            <T kind="h1" style={{ fontSize: 36, lineHeight: 44 }} color={colors.primary}>{attempt.score} / {bank.length}</T>
            <T kind="body">{pts} of {item.points} points</T>
            <T kind="caption" color={colors.textSecondary}>Submitted {attempt.submittedAt}{attempt.timedOut ? ' · time ran out' : ''}</T>
          </Card>
          <Banner tone="info" title="One attempt used" body="Your teacher can see this score. Review the answers below to learn from any mistakes." />
          <Section title="Answers">
            {bank.map((qq, i) => {
              const mine = attempt.answers[i];
              const result = mine === undefined ? 'skipped' : mine === qq.correct ? 'right' : 'wrong';
              return (
                <Card key={i} style={{ gap: space.s }}>
                  <Row gap={8}>
                    <T kind="overline" color={colors.textSecondary} style={{ flex: 1 }}>QUESTION {i + 1}</T>
                    {result === 'right' ? <Tag tone="success" label="Correct" /> : result === 'wrong' ? <Tag tone="error" label="Wrong" /> : <Tag tone="neutral" label="Not answered" />}
                  </Row>
                  <T kind="title">{qq.q}</T>
                  {qq.options.map((o, oi) => <RadioRow key={oi} label={o} selected={mine === oi} disabled onPress={() => {}} mark={oi === qq.correct ? 'right' : mine === oi ? 'wrong' : undefined} />)}
                  <T kind="body">{qq.why}</T>
                  <Row gap={6}><Icon name="doc" size={16} color={colors.textSecondary} /><T kind="caption" color={colors.textSecondary}>{qq.ref}</T></Row>
                </Card>
              );
            })}
          </Section>
        </ScrollView>
      </SafeAreaView>
    );
  }

  /* ----- Closed and never attempted ----- */
  if (closed && !attempt) {
    return shell(<>
      <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
      <T kind="h1">{item.title}</T>
      <Tag tone="error" label="Missed — closed" />
      <Banner tone="error" title="Quiz closed" body={`This quiz closed on ${item.due}. Contact your teacher if you missed it for a valid reason.`} />
    </>);
  }

  /* ----- Intro: one attempt, confirm before the timer starts ----- */
  if (!attempt) {
    const days = item.due ? daysFromToday(item.due) : null;
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar title="Quiz" back actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }}>
          <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
          <T kind="h1">{item.title}</T>
          {days !== null && <Tag tone={days <= 2 ? 'error' : 'neutral'} label={`Closes ${inDays(days)}`} />}
          <Card style={{ gap: space.s }}>
            <Row gap={10}><Icon name="quiz" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{bank.length} questions · {item.points} points</T></Row>
            <Row gap={10}><Icon name="clock" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{item.duration} minutes once you start</T></Row>
            <Row gap={10}><Icon name="calendar" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>Closes {item.due}</T></Row>
          </Card>
          <Section title="Before you start">
            <T kind="body">{item.details}</T>
            <T kind="body">• You have one attempt. The timer keeps running if you leave the quiz.</T>
            <T kind="body">• Your answers are saved as you go. When time runs out, what you have is submitted.</T>
          </Section>
          {!!err && <Banner tone="error" title="Quiz didn’t start" body={err} />}
          {offline && !err && <Banner tone="warning" title="You’re offline" body="Starting the quiz needs an internet connection." />}
        </ScrollView>
        <StickyBar><Button label="Start quiz" icon="clock" onPress={() => setConfirmStart(true)} loading={busy} style={{ flex: 1 }} accessibilityHint={`Starts the ${item.duration}-minute timer`} /></StickyBar>
        <Dialog visible={confirmStart} title={`Start ${item.title.split(' — ')[0]}?`} confirmLabel="Start now" cancelLabel="Not yet" onCancel={() => setConfirmStart(false)} onConfirm={start}
          body={`The ${item.duration}-minute timer starts now and you have one attempt. Make sure you have a quiet place and a steady connection.`} />
      </SafeAreaView>
    );
  }

  /* ----- In progress ----- */
  const qq = bank[q];
  const low = left <= 60;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title={item.title.split(' — ')[0]} back onBack={() => setLeave(true)} actions={false} />
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }}>
        <Row gap={8}>
          <T kind="caption" color={colors.textSecondary} style={{ flex: 1 }}>{answered} of {bank.length} answered</T>
          <View accessible accessibilityLabel={`${Math.floor(left / 60)} minutes ${left % 60} seconds left`} accessibilityLiveRegion={low ? 'polite' : 'none'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 32, borderRadius: 16, backgroundColor: low ? colors.errorTint : colors.primaryTint }}>
            <Icon name="clock" size={16} color={low ? colors.error : colors.primary} />
            <T kind="caption" color={low ? colors.error : colors.primary} style={{ fontFamily: font.semibold }}>{clock(left)} left</T>
          </View>
        </Row>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.divider, overflow: 'hidden' }}>
          <View style={{ width: `${(answered / bank.length) * 100}%`, height: 6, backgroundColor: colors.primary }} />
        </View>
        {low && <Banner tone="error" title="Less than a minute left" body="Your answers so far are submitted automatically when time runs out." />}
        {/* Question navigator: answered questions are filled and ticked, not only coloured. */}
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {bank.map((_, i) => {
            const has = attempt.answers[i] !== undefined;
            const cur = i === q;
            return (
              <View key={i} style={{ borderRadius: radius.control, borderWidth: cur ? 2 : 1, borderColor: cur ? colors.primary : colors.border, backgroundColor: has ? colors.primaryTint : colors.surface }}>
                <Button kind="text" label={`${i + 1}${has ? ' ✓' : ''}`} onPress={() => setQ(i)} style={{ minWidth: TOUCH, paddingHorizontal: 8 }}
                  accessibilityHint={`Question ${i + 1}, ${has ? 'answered' : 'not answered'}`} />
              </View>
            );
          })}
        </Row>
        <Card style={{ gap: space.s }}>
          <T kind="overline" color={colors.textSecondary}>QUESTION {q + 1} OF {bank.length}</T>
          <T kind="title">{qq.q}</T>
          <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
            {qq.options.map((o, oi) => <RadioRow key={oi} label={o} selected={attempt.answers[q] === oi} onPress={() => { setErr(''); answerQuiz(id, q, oi); }} disabled={busy} />)}
          </View>
        </Card>
        {!!err && <Banner tone="error" title="Not submitted" body={err} />}
      </ScrollView>
      <StickyBar>
        <Button kind="secondary" label="Previous" onPress={() => setQ(q - 1)} disabled={q === 0 || busy} style={{ flex: 1 }} />
        {q < bank.length - 1
          ? <Button label="Next" onPress={() => setQ(q + 1)} disabled={busy} style={{ flex: 1 }} />
          : <Button label="Submit quiz" onPress={() => setConfirmSubmit(true)} loading={busy} style={{ flex: 1 }} />}
      </StickyBar>
      <Dialog visible={confirmSubmit} title="Submit your quiz?" confirmLabel="Submit" cancelLabel="Keep working" onCancel={() => setConfirmSubmit(false)} onConfirm={() => submit(false)}
        body={answered < bank.length ? `You answered ${answered} of ${bank.length}. Unanswered questions get no marks. You can’t change answers after submitting.` : `You answered all ${bank.length} questions. You can’t change answers after submitting.`} />
      <Dialog visible={leave} title="Leave the quiz?" confirmLabel="Leave" cancelLabel="Stay" onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }}
        body={`The timer keeps running (${clock(left)} left). Your answers are saved — come back before time runs out to finish.`} />
    </SafeAreaView>
  );
}

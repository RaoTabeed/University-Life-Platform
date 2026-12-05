import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, BottomSheet, Button, Card, Chip, ChipRow, Dialog, EmptyState, Field, Row, SelectField, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { Icon, type IconName } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { useApp } from '@/store/app';
import { addDays, dayLabel, isPastDue, TODAY, toMinutes } from '@/data/mock';
import {
  Answer, answerQuestion, Busy, classesOn, DraftSession, findClash, PLAN_LENGTHS, PLAN_TIMES, QuizQ, Source, sourceById, sourcesFor, STUDY, suggestPlan,
} from '@/data/study';
import { colors, font, radius, space, TOUCH } from '@/theme';

const MODES = ['Ask', 'Summarize', 'Quiz me', 'Study plan'] as const;
type Mode = (typeof MODES)[number];
const Q_MIN = 8;
const Q_MAX = 300;
const SAMPLE_NOTE = 'Written in advance, not by a live AI. Check it against the source before you rely on it.';
const listNames = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

// Study with AI: Ask, Summarize, Quiz me and Study plan.
// No live AI is connected: every answer is a labelled SAMPLE built from this course's materials, with source links to check it.
// States: loading, no materials, generating (with Stop), answer, uncertain (not in the selected materials), declined (graded work),
// offline error (retry or labelled sample), quiz feedback, plan clash, plan save error (draft kept), saved (with Undo).
export default function StudyWithAI() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { courses, offline } = useApp();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);
  const c = courses.find((x) => x.id === id);
  // Only materials the teacher has posted in this course are used (authorised sources).
  const sources = useMemo(() => (c ? sourcesFor(c.id).filter((s) => c.items.some((i) => i.id === s.itemId)) : []), [c]);
  const [mode, setMode] = useState<Mode>('Ask');
  const [viewing, setViewing] = useState<{ source: Source; ref: string } | null>(null);
  const [drafts, setDrafts] = useState<DraftSession[]>([]);
  const [leave, setLeave] = useState(false);
  const planDirty = drafts.length > 0;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (planDirty) { setLeave(true); return true; } return false; });
    return () => sub.remove();
  }, [planDirty]);

  const shell = (body: React.ReactNode) => (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="Study with AI" back onBack={() => (planDirty ? setLeave(true) : router.back())} actions={false} />
      {body}
    </SafeAreaView>
  );
  if (loading) return shell(<View style={{ padding: space.l }}><Skeleton lines={3} message="Loading your course materials…" /></View>);
  if (!c) return shell(<View style={{ padding: space.l }}><EmptyState icon="book" title="Course not found" body="It may have been archived." actionLabel="Back" onAction={() => router.back()} /></View>);
  if (sources.length === 0 || !STUDY[c.id]) {
    return shell(
      <View style={{ padding: space.l, gap: space.m }}>
        <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
        <EmptyState icon="material" title="No materials to study from yet" body="When your teacher posts notes or slides in this course, you can ask questions about them here." actionLabel="Back to course" onAction={() => router.back()} />
      </View>,
    );
  }
  const open = (sourceId: string, ref: string) => { const s = sourceById(sourceId); if (s) setViewing({ source: s, ref }); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title="Study with AI" back onBack={() => (planDirty ? setLeave(true) : router.back())} actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
          <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
          <Banner tone="info" title="Sample answers" body={`No live AI is connected. Answers are written in advance from this course’s ${sources.length} materials, and each one links to its source so you can check it.`} />
          {offline && <Banner tone="warning" title="You’re offline" body="New answers need an internet connection. You can still open your materials, or see a labelled sample." />}
          <ModeTabs value={mode} onChange={setMode} />
          <Panel show={mode === 'Ask'}><AskPanel courseId={c.id} sources={sources} onOpen={open} /></Panel>
          <Panel show={mode === 'Summarize'}><SummaryPanel courseId={c.id} sources={sources} onOpen={open} /></Panel>
          <Panel show={mode === 'Quiz me'}><QuizPanel courseId={c.id} sources={sources} onOpen={open} /></Panel>
          <Panel show={mode === 'Study plan'}><PlanPanel courseId={c.id} sources={sources} drafts={drafts} setDrafts={setDrafts} /></Panel>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheet visible={!!viewing} onClose={() => setViewing(null)} title={viewing?.source.title ?? 'Source'}>
        {viewing && (
          <View style={{ gap: space.s }}>
            <Row gap={6}><Icon name="doc" size={16} color={colors.textSecondary} /><T kind="caption" color={colors.textSecondary} style={{ fontFamily: font.semibold }}>{viewing.ref}</T></Row>
            <ScrollView style={{ maxHeight: 280 }}><T kind="body">{viewing.source.text}</T></ScrollView>
            <T kind="caption" color={colors.textSecondary}>From {c.code} course materials · posted by your teacher</T>
            <Button kind="secondary" label="Open in course" icon="book" full onPress={() => { setViewing(null); router.push(`/course/${c.id}`); }} />
          </View>
        )}
      </BottomSheet>
      <Dialog visible={leave} title="Discard suggested sessions?" body="Your study plan isn’t saved. Nothing will be added to your Calendar." confirmLabel="Discard" cancelLabel="Keep editing" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); setDrafts([]); router.back(); }} />
    </SafeAreaView>
  );
}

// The four modes as a 2 × 2 set of tabs, so none is hidden off-screen.
const MODE_ICON: Record<Mode, IconName> = { Ask: 'sparkle', Summarize: 'doc', 'Quiz me': 'quiz', 'Study plan': 'calendar' };
function ModeTabs({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {MODES.map((m) => {
        const sel = m === value;
        return (
          <Pressable key={m} accessibilityRole="tab" accessibilityLabel={m} accessibilityState={{ selected: sel }} aria-selected={sel} onPress={() => onChange(m)}
            style={({ pressed }) => [{ flexBasis: '45%', flexGrow: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: sel ? 2 : 1, borderColor: sel ? colors.primary : colors.border, backgroundColor: sel ? colors.primaryTint : colors.surface }, pressed && { opacity: 0.85 }]}>
            {/* Selected = tick + thick border + colour, so colour is never the only signal. */}
            <Icon name={sel ? 'check' : MODE_ICON[m]} size={20} color={sel ? colors.primary : colors.textSecondary} />
            <T kind="title" color={sel ? colors.primary : colors.text} style={{ flex: 1 }} numberOfLines={1}>{m}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

// Panels stay mounted so switching mode keeps answers, quiz choices and the plan.
const Panel = ({ show, children }: { show: boolean; children: React.ReactNode }) => <View style={{ gap: space.m, display: show ? 'flex' : 'none' }}>{children}</View>;

/* ---------- Shared pieces ---------- */
// A simulated AI request: Stop cancels it, failures can be retried or replaced by a labelled sample.
function useGenerate() {
  const { askStudy } = useApp();
  const token = useRef(0);
  const last = useRef<(() => void) | null>(null);
  const sample = useRef<(() => void) | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = <V,>(fn: () => V, done: (v: V, offlineSample: boolean) => void) => {
    const t = ++token.current;
    last.current = () => run(fn, done);
    sample.current = () => done(fn(), true);
    setBusy(true); setFailed(false);
    askStudy(fn)
      .then((v) => { if (t === token.current) done(v, false); })
      .catch(() => { if (t === token.current) setFailed(true); })
      .finally(() => { if (t === token.current) setBusy(false); });
  };
  return {
    busy, failed, run,
    stop: () => { token.current++; setBusy(false); },
    retry: () => last.current?.(),
    showSample: () => { setFailed(false); sample.current?.(); },
    reset: () => { token.current++; setBusy(false); setFailed(false); },
  };
}

function Generating({ message, onStop }: { message: string; onStop: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, paddingLeft: space.m, paddingRight: 4, minHeight: 64 }}>
      <ActivityIndicator color={colors.primary} />
      <T kind="body" style={{ flex: 1 }}>{message}</T>
      <Button kind="text" label="Stop" onPress={onStop} accessibilityHint="Cancels this request. Nothing is lost." />
    </View>
  );
}

function AiError({ what, sampleLabel, onRetry, onSample }: { what: string; sampleLabel: string; onRetry: () => void; onSample: () => void }) {
  return (
    <Banner tone="error" title="Couldn’t reach Study with AI" body={`No internet connection. ${what}`}
      action={<Row gap={0} style={{ flexWrap: 'wrap', marginLeft: -12 }}><Button kind="text" label="Try again" onPress={onRetry} style={{ minHeight: 40 }} /><Button kind="text" label={sampleLabel} onPress={onSample} style={{ minHeight: 40 }} /></Row>} />
  );
}

function SampleTags({ label, offlineSample }: { label: string; offlineSample?: boolean }) {
  return <Row gap={6} style={{ flexWrap: 'wrap' }}><Tag tone="info" label={label} />{offlineSample && <Tag tone="neutral" label="Offline sample" />}</Row>;
}

function SourceLink({ source, refText, onOpen }: { source: Source; refText: string; onOpen: (id: string, ref: string) => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`Source: ${source.title}, ${refText}`} accessibilityHint="Opens the material so you can check the answer" onPress={() => onOpen(source.id, refText)}
      style={({ pressed }) => [{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderRadius: radius.control, backgroundColor: pressed ? colors.primaryTint : '#F5F8FD', borderWidth: 1, borderColor: '#D5E0F2' }]}>
      <Icon name="link" size={18} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <T kind="caption" color={colors.primary} style={{ fontFamily: font.semibold }} numberOfLines={1}>{source.title}</T>
        <T kind="caption" color={colors.textSecondary}>{refText}</T>
      </View>
      <Icon name="chevron" size={16} color={colors.primary} />
    </Pressable>
  );
}

/* ---------- Ask My Course ---------- */
type Asked = { key: string; q: string; a: Answer; used: string[]; offlineSample: boolean };

function AskPanel({ courseId, sources, onOpen }: { courseId: string; sources: Source[]; onOpen: (id: string, ref: string) => void }) {
  const [selected, setSelected] = useState<string[]>(() => sources.map((s) => s.id));
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [pending, setPending] = useState('');
  const [history, setHistory] = useState<Asked[]>([]);
  const gen = useGenerate();
  const used = sources.filter((s) => selected.includes(s.id));

  const ask = (text = q, ids = selected) => {
    const t = text.trim();
    if (!ids.length) return setErr('Choose at least one material to use.');
    if (!t) return setErr('Type a question first.');
    if (t.length < Q_MIN) return setErr('Add a little more detail so the answer can be specific.');
    if (t.length > Q_MAX) return setErr(`Keep your question under ${Q_MAX} characters (${t.length} now).`);
    setErr(''); setQ(t); setPending(t);
    const names = sources.filter((s) => ids.includes(s.id)).map((s) => s.short);
    gen.run(() => answerQuestion(courseId, t, ids), (a, offlineSample) => {
      setHistory((h) => [{ key: `${Date.now()}`, q: t, a, used: names, offlineSample }, ...h]);
      setQ(''); setPending('');
    });
  };
  const toggle = (sid: string) => { setErr(''); setSelected((p) => (p.includes(sid) ? p.filter((x) => x !== sid) : [...p, sid])); };

  return (
    <>
      <View style={{ gap: 8 }}>
        <T kind="caption" style={{ fontFamily: font.semibold }}>Materials to use ({used.length} of {sources.length})</T>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>{sources.map((s) => <Chip key={s.id} label={s.short} selected={selected.includes(s.id)} onPress={() => toggle(s.id)} />)}</Row>
        <T kind="caption" color={colors.textSecondary}>Answers only use the materials you select.</T>
      </View>
      <Field label="Your question" value={q} onChangeText={(v) => { setQ(v); setErr(''); setPending(''); }} placeholder={`e.g. ${STUDY[courseId].suggestions[0]}`} multiline
        error={err} help={`Ask about ${listNames(used.map((s) => s.short)) || 'your materials'}. Up to ${Q_MAX} characters.`} editable={!gen.busy} returnKeyType="send" blurOnSubmit onSubmitEditing={() => ask()} />
      <Button label="Ask" icon="sparkle" onPress={() => ask()} disabled={gen.busy} full />
      {history.length === 0 && !gen.busy && !gen.failed && (
        <View style={{ gap: 8 }}>
          <T kind="caption" style={{ fontFamily: font.semibold }}>Try asking</T>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>{STUDY[courseId].suggestions.map((sq) => <Chip key={sq} label={sq} onPress={() => { setQ(sq); ask(sq); }} />)}</Row>
        </View>
      )}
      {gen.busy && <Generating message={`Searching ${listNames(used.map((s) => s.short))}…`} onStop={gen.stop} />}
      {gen.failed && <AiError what="Your question is still here." sampleLabel="Show sample answer" onRetry={gen.retry} onSample={gen.showSample} />}
      {!!pending && !gen.busy && !gen.failed && <T kind="caption" color={colors.textSecondary}>Stopped. Your question is still in the box.</T>}
      {history.map((h) => <AnswerCard key={h.key} item={h} sources={sources} onOpen={onOpen}
        onUse={(ids) => { const next = [...new Set([...selected, ...ids])]; setSelected(next); ask(h.q, next); }} />)}
    </>
  );
}

function AnswerCard({ item, sources, onOpen, onUse }: { item: Asked; sources: Source[]; onOpen: (id: string, ref: string) => void; onUse: (ids: string[]) => void }) {
  const { a } = item;
  return (
    <Card style={{ gap: space.s }}>
      <View style={{ gap: 2 }}>
        <T kind="overline" color={colors.textSecondary}>YOU ASKED</T>
        <T kind="title">{item.q}</T>
      </View>
      <View style={{ height: 1, backgroundColor: colors.divider }} />
      {a.kind === 'answer' ? (
        <>
          <SampleTags label="Sample answer" offlineSample={item.offlineSample} />
          <T kind="body">{a.text}</T>
          <T kind="caption" style={{ fontFamily: font.semibold }}>Sources</T>
          {a.sources.map((s) => { const src = sources.find((x) => x.id === s.id); return src ? <SourceLink key={s.id} source={src} refText={s.ref} onOpen={onOpen} /> : null; })}
          <T kind="caption" color={colors.textSecondary}>{SAMPLE_NOTE}</T>
        </>
      ) : a.kind === 'unsupported' ? (
        <>
          <Tag tone="warning" label="Uncertain" />
          <T kind="title">Not in your selected materials</T>
          {a.missing?.length ? (
            <>
              <T kind="body">This is covered in {listNames(a.missing.map((m) => sources.find((s) => s.id === m)?.title ?? m))}, which you didn’t select. I won’t answer from materials you left out.</T>
              <Button kind="secondary" label={`Use ${listNames(a.missing.map((m) => sources.find((s) => s.id === m)?.short ?? m))} and ask again`} onPress={() => onUse(a.missing!)} full />
            </>
          ) : (
            <T kind="body">I couldn’t find this in {listNames(item.used)}, so I won’t guess. Try different words, or ask your teacher in class.</T>
          )}
        </>
      ) : (
        <>
          <Tag tone="neutral" label="Can’t help with this" />
          <T kind="body">I can explain topics and give you practice, but I can’t do graded work for you. Ask about the part you’re stuck on, or try Quiz me.</T>
        </>
      )}
    </Card>
  );
}

/* ---------- Summarize ---------- */
function SummaryPanel({ courseId, sources, onOpen }: { courseId: string; sources: Source[]; onOpen: (id: string, ref: string) => void }) {
  const [pick, setPick] = useState(sources[0].short);
  const [result, setResult] = useState<{ sourceId: string; points: string[]; offlineSample: boolean } | null>(null);
  const gen = useGenerate();
  const src = sources.find((s) => s.short === pick) ?? sources[0];
  const summarize = () => { setResult(null); gen.run(() => STUDY[courseId].summaries[src.id] ?? [], (points, offlineSample) => setResult({ sourceId: src.id, points, offlineSample })); };
  const shown = result && sources.find((s) => s.id === result.sourceId);

  return (
    <>
      <View style={{ gap: 8 }}>
        <T kind="caption" style={{ fontFamily: font.semibold }}>Material</T>
        <ChipRow options={sources.map((s) => s.short)} value={pick} onChange={(v) => { setPick(v); setResult(null); gen.reset(); }} />
        <T kind="caption" color={colors.textSecondary}>{src.title}</T>
      </View>
      <Button label={`Summarize ${src.short}`} icon="sparkle" onPress={summarize} disabled={gen.busy} full />
      {gen.busy && <Generating message={`Summarizing ${src.short}…`} onStop={gen.stop} />}
      {gen.failed && <AiError what="Nothing was lost." sampleLabel="Show sample summary" onRetry={gen.retry} onSample={gen.showSample} />}
      {shown && result && (
        <Card style={{ gap: space.s }}>
          <SampleTags label="Sample summary" offlineSample={result.offlineSample} />
          <T kind="title">{shown.title}</T>
          {result.points.map((p, i) => (
            <Row key={i} gap={8} style={{ alignItems: 'flex-start' }}><T kind="body" color={colors.primary}>•</T><T kind="body" style={{ flex: 1 }}>{p}</T></Row>
          ))}
          <T kind="caption" style={{ fontFamily: font.semibold }}>Source</T>
          <SourceLink source={shown} refText={shown.ref} onOpen={onOpen} />
          <T kind="caption" color={colors.textSecondary}>{SAMPLE_NOTE}</T>
        </Card>
      )}
    </>
  );
}

/* ---------- Quiz me ---------- */
function QuizPanel({ courseId, sources, onOpen }: { courseId: string; sources: Source[]; onOpen: (id: string, ref: string) => void }) {
  const [pick, setPick] = useState(sources[0].short);
  const [quiz, setQuiz] = useState<{ sourceId: string; qs: QuizQ[]; offlineSample: boolean } | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [err, setErr] = useState('');
  const gen = useGenerate();
  const src = sources.find((s) => s.short === pick) ?? sources[0];
  const quizSrc = quiz ? sources.find((s) => s.id === quiz.sourceId) : undefined;
  const score = quiz ? quiz.qs.filter((q, i) => answers[i] === q.correct).length : 0;

  const start = () => {
    setQuiz(null); setAnswers({}); setChecked(false); setErr('');
    gen.run(() => STUDY[courseId].quizzes[src.id] ?? [], (qs, offlineSample) => setQuiz({ sourceId: src.id, qs, offlineSample }));
  };
  const check = () => {
    if (Object.keys(answers).length === 0) return setErr('Answer at least one question first.');
    setErr(''); setChecked(true);
  };

  return (
    <>
      <View style={{ gap: 8 }}>
        <T kind="caption" style={{ fontFamily: font.semibold }}>Material</T>
        <ChipRow options={sources.map((s) => s.short)} value={pick} onChange={(v) => { setPick(v); setQuiz(null); setChecked(false); setAnswers({}); setErr(''); gen.reset(); }} />
        <T kind="caption" color={colors.textSecondary}>{src.title}</T>
      </View>
      {!quiz && <Button label="Start practice" icon="quiz" onPress={start} disabled={gen.busy} full />}
      {gen.busy && <Generating message={`Writing practice questions on ${src.short}…`} onStop={gen.stop} />}
      {gen.failed && <AiError what="Nothing was lost." sampleLabel="Show sample questions" onRetry={gen.retry} onSample={gen.showSample} />}
      {quiz && quizSrc && (
        <>
          <SampleTags label="Sample questions" offlineSample={quiz.offlineSample} />
          <T kind="caption" color={colors.textSecondary}>Practice only — not graded and not sent to your teacher. Skip any question you like.</T>
          {quiz.qs.map((q, qi) => {
            const chosen = answers[qi];
            const result = !checked ? null : chosen === undefined ? 'skipped' : chosen === q.correct ? 'right' : 'wrong';
            return (
              <Card key={qi} style={{ gap: space.s }}>
                <Row gap={8}>
                  <T kind="overline" color={colors.textSecondary} style={{ flex: 1 }}>QUESTION {qi + 1} OF {quiz.qs.length}</T>
                  {result === 'right' && <Tag tone="success" label="Correct" />}
                  {result === 'wrong' && <Tag tone="error" label="Not quite" />}
                  {result === 'skipped' && <Tag tone="neutral" label="Skipped" />}
                </Row>
                <T kind="title">{q.q}</T>
                <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
                  {q.options.map((o, oi) => {
                    const sel = chosen === oi;
                    const isRight = checked && oi === q.correct;
                    const isWrong = checked && sel && oi !== q.correct;
                    const border = isRight ? colors.success : isWrong ? colors.error : sel ? colors.primary : colors.border;
                    return (
                      <Pressable key={oi} accessibilityRole="radio" aria-checked={sel} accessibilityState={{ disabled: checked }} disabled={checked}
                        accessibilityLabel={`${o}${isRight ? ', correct answer' : ''}${isWrong ? ', your answer, not correct' : ''}`}
                        onPress={() => { setErr(''); setAnswers((p) => ({ ...p, [qi]: oi })); }}
                        style={({ pressed }) => [{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.control, borderWidth: sel || isRight ? 2 : 1, borderColor: border, backgroundColor: isRight ? colors.successTint : isWrong ? colors.errorTint : sel ? colors.primaryTint : colors.surface }, pressed && { opacity: 0.85 }]}>
                        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: border, alignItems: 'center', justifyContent: 'center' }}>
                          {sel && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: border }} />}
                        </View>
                        <T kind="body" style={{ flex: 1 }}>{o}</T>
                        {isRight && <Icon name="checkCircle" size={20} color={colors.success} />}
                        {isWrong && <Icon name="error" size={20} color={colors.error} />}
                      </Pressable>
                    );
                  })}
                </View>
                {checked && (
                  <>
                    <T kind="body">{q.why}</T>
                    <SourceLink source={quizSrc} refText={q.ref} onOpen={onOpen} />
                  </>
                )}
              </Card>
            );
          })}
          {!!err && <Row gap={6}><Icon name="error" size={16} color={colors.error} /><T kind="caption" color={colors.error} style={{ flex: 1 }}>{err}</T></Row>}
          {checked ? (
            <>
              <Banner tone={score === quiz.qs.length ? 'success' : 'info'} title={`You got ${score} of ${quiz.qs.length} right`}
                body={score === quiz.qs.length ? 'Well done. Try another material next.' : 'Open the sources above to review what you missed.'} />
              <Button kind="secondary" label="Try these again" onPress={() => { setAnswers({}); setChecked(false); }} full />
            </>
          ) : (
            <Button label="Check answers" icon="check" onPress={check} full />
          )}
        </>
      )}
    </>
  );
}

/* ---------- Study plan ---------- */
function PlanPanel({ courseId, sources, drafts, setDrafts }: { courseId: string; sources: Source[]; drafts: DraftSession[]; setDrafts: (d: DraftSession[] | ((p: DraftSession[]) => DraftSession[])) => void }) {
  const { courses, user, submissions, events, registered, cancellations, studySessions, saveStudySessions, removeStudySessions, timetable } = useApp();
  const toast = useToast();
  const course = courses.find((c) => c.id === courseId)!;
  const goals = useMemo(() => course.items
    .filter((i) => (i.type === 'assignment' || i.type === 'quiz') && i.due && !isPastDue(i.due) && !submissions[`${user?.id}:${i.id}`])
    .map((i) => ({ label: `${i.title.split(' — ')[0]} — due ${i.due}`, item: i })), [course, submissions, user]);
  const GENERAL = 'General revision — next 3 days';
  const [goal, setGoal] = useState(goals[0]?.label ?? GENERAL);
  const [length, setLength] = useState('60 min');
  const [saveErr, setSaveErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const gen = useGenerate();
  const minutes = parseInt(length, 10);
  const goalItem = goals.find((g) => g.label === goal)?.item;

  // Everything already in the student's day: classes (minus cancelled ones), registered events and saved study sessions.
  const busyOn = (date: string): Busy[] => [
    ...classesOn(date, cancellations, timetable),
    ...events.filter((e) => registered[e.id] && e.date === date).map((e) => ({ date, start: toMinutes(e.time), end: toMinutes(e.time) + 120, title: `${e.title}, ${e.time}` })),
    ...studySessions.filter((s) => s.date === date).map((s) => ({ date, start: toMinutes(s.time), end: toMinutes(s.time) + s.minutes, title: `Study session, ${s.time}` })),
  ];
  const clashOf = (d: DraftSession) => findClash(d.date, d.time, d.minutes, [
    ...busyOn(d.date),
    ...drafts.filter((x) => x.key !== d.key && x.date === d.date).map((x) => ({ date: x.date, start: toMinutes(x.time), end: toMinutes(x.time) + x.minutes, title: `your other session at ${x.time}` })),
  ]);
  const clashes = drafts.filter((d) => clashOf(d)).length;

  const suggest = () => {
    setSaveErr(''); setSaved(null); setDrafts([]);
    const short = goalItem?.title.split(' — ')[0];
    const steps = goalItem?.type === 'assignment'
      ? [`Plan the work for ${short}`, `Work on ${short}`, `Final check of ${short}`]
      : [...sources.map((s) => `Revise ${s.topic} (${s.short})`), 'Quiz me practice and review mistakes'];
    const busy = [1, 2, 3, 4, 5].flatMap((n) => busyOn(dayLabel(addDays(TODAY, n))));
    gen.run(() => suggestPlan(goalItem?.due, minutes, steps, busy), (list) => setDrafts(list));
  };
  const save = async () => {
    setSaving(true); setSaveErr('');
    try {
      const list = await saveStudySessions(drafts.map(({ date, time, minutes: m, title }) => ({ courseId, date, time, minutes: m, title })));
      setDrafts([]); setSaved(list.length);
      toast({ text: `${list.length} study session${list.length === 1 ? '' : 's'} added to Calendar`, action: { label: 'Undo', onPress: () => { removeStudySessions(list.map((x) => x.id)); setSaved(null); } } });
    } catch {
      setSaveErr('No internet connection. Your plan is still here — tap Save to try again.');
    } finally { setSaving(false); }
  };

  return (
    <>
      <SelectField label="What are you studying for?" value={goal} options={[...goals.map((g) => g.label), GENERAL]} onChange={(v) => { setGoal(v); setDrafts([]); setSaved(null); gen.reset(); }} icon="assignment" sheetTitle="Choose a goal" disabled={gen.busy || saving} />
      <View style={{ gap: 8 }}>
        <T kind="caption" style={{ fontFamily: font.semibold }}>Length of each session</T>
        <ChipRow options={PLAN_LENGTHS} value={length} onChange={(v) => { setLength(v); setDrafts((p) => p.map((d) => ({ ...d, minutes: parseInt(v, 10) }))); }} />
      </View>
      {drafts.length === 0 && saved === null && <Button label="Suggest sessions" icon="sparkle" onPress={suggest} disabled={gen.busy} full />}
      {gen.busy && <Generating message="Checking your classes and events…" onStop={gen.stop} />}
      {gen.failed && <AiError what="Nothing was added to your Calendar." sampleLabel="Show sample plan" onRetry={gen.retry} onSample={gen.showSample} />}

      {saved !== null && (
        <Banner tone="success" title={`${saved} session${saved === 1 ? '' : 's'} saved to your Calendar`} body="You can see them in Calendar under Study."
          action={<Row gap={0} style={{ marginLeft: -12, flexWrap: 'wrap' }}><Button kind="text" label="Open Calendar" onPress={() => router.push('/student/calendar')} style={{ minHeight: 40 }} /><Button kind="text" label="Plan again" onPress={() => setSaved(null)} style={{ minHeight: 40 }} /></Row>} />
      )}

      {drafts.length > 0 && (
        <>
          <SampleTags label="Suggested plan" />
          <T kind="caption" color={colors.textSecondary}>Placed around your classes and events. Change or remove any session — only what you save goes to your Calendar.</T>
          {drafts.map((d, i) => {
            const clash = clashOf(d);
            return (
              <Card key={d.key} style={{ gap: space.s }}>
                <Row gap={8} style={{ alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T kind="overline" color={colors.textSecondary}>SESSION {i + 1} · {d.date.toUpperCase()}</T>
                    <T kind="title">{d.title}</T>
                    <T kind="caption" color={colors.textSecondary}>{d.time} · {d.minutes} min</T>
                  </View>
                  {clash ? <Tag tone="error" label="Clash" /> : <Tag tone="success" label="Free" />}
                </Row>
                <SelectField label={`Time on ${d.date}`} value={d.time} options={PLAN_TIMES} sheetTitle={`Choose a time on ${d.date}`} disabled={saving}
                  onChange={(v) => { setSaveErr(''); setDrafts((p) => p.map((x) => (x.key === d.key ? { ...x, time: v } : x))); }}
                  error={clash ? `Clashes with ${clash.title}. Choose another time.` : undefined} />
                <Button kind="text" label="Remove session" icon="close" onPress={() => setDrafts((p) => p.filter((x) => x.key !== d.key))} disabled={saving} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
              </Card>
            );
          })}
          {!!saveErr && <Banner tone="error" title="Sessions not saved" body={saveErr} />}
          <Button label={`Save ${drafts.length} session${drafts.length === 1 ? '' : 's'} to Calendar`} icon="calendar" onPress={save} loading={saving} disabled={clashes > 0} full
            accessibilityHint={clashes > 0 ? 'Fix the clashing times first' : undefined} />
          {clashes > 0 && <T kind="caption" color={colors.error}>Fix {clashes} clashing session{clashes === 1 ? '' : 's'} before saving.</T>}
          <Button kind="text" label="Discard all" onPress={() => setDrafts([])} disabled={saving} style={{ alignSelf: 'center' }} />
        </>
      )}
    </>
  );
}

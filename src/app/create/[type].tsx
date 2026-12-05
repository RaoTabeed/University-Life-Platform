import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Chip, Dialog, Field, Row, StickyBar, T, TopBar } from '@/components/ui';
import { ITEM_META } from '@/components/screens';
import { useToast } from '@/components/Toast';
import { useApp } from '@/store/app';
import type { ItemType } from '@/data/mock';
import { colors, space } from '@/theme';

const DATE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/;
const TIME = /^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/;

// Create assignment / quiz / notes / announcement — one form, fields depend on the type. Inline validation.
export default function CreateItem() {
  const { type, course } = useLocalSearchParams<{ type: ItemType; course: string }>();
  const { courses, addItem } = useApp();
  const toast = useToast();
  const c = courses.find((x) => x.id === course);
  const meta = ITEM_META[type] ?? ITEM_META.assignment;
  const [f, setF] = useState({ title: '', details: '', date: '', time: '11:59 PM', points: type === 'quiz' ? '10' : '100', duration: '15', questions: '10', link: '' });
  const [errs, setErrs] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [discard, setDiscard] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => { setF((p) => ({ ...p, [k]: v })); setErrs((e) => ({ ...e, [k]: undefined })); };
  const needsDue = type === 'assignment' || type === 'quiz';
  const dirty = Object.entries(f).some(([k, v]) => v && !['time', 'points', 'duration', 'questions'].includes(k));

  const check = (k: keyof typeof f): string | undefined => {
    const v = f[k].trim();
    if (k === 'title' && type !== 'announcement' && v.length < 3) return 'Give it a title (at least 3 characters).';
    if (k === 'details' && type === 'announcement' && v.length < 5) return 'Write the announcement (at least 5 characters).';
    if (!needsDue) return;
    if (k === 'date' && !DATE.test(v)) return 'Use the format Wed 9 Dec.';
    if (k === 'time' && !TIME.test(v)) return 'Use the format 11:59 PM.';
    if (k === 'points' && !(+v >= 1 && +v <= 100)) return 'Enter 1 to 100 points.';
    if (type === 'quiz' && k === 'duration' && !(+v >= 5 && +v <= 180)) return 'Enter 5 to 180 minutes.';
    if (type === 'quiz' && k === 'questions' && !(+v >= 1 && +v <= 50)) return 'Enter 1 to 50 questions.';
  };
  const blur = (k: keyof typeof f) => () => f[k] && setErrs((e) => ({ ...e, [k]: check(k) }));
  const post = async () => {
    setFormErr('');
    const e: Record<string, string | undefined> = {};
    (Object.keys(f) as (keyof typeof f)[]).forEach((k) => { const m = check(k); if (m) e[k] = m; });
    setErrs(e); if (Object.values(e).some(Boolean)) return;
    setBusy(true);
    try {
      await addItem(course, {
        type, title: type === 'announcement' ? f.details.trim().slice(0, 48) : f.title.trim(), details: type === 'announcement' ? f.details.trim() : f.details.trim() || 'No instructions.',
        due: needsDue ? `${f.date.trim()}, ${f.time.trim()}` : undefined, points: needsDue ? +f.points : undefined,
        duration: type === 'quiz' ? +f.duration : undefined, questions: type === 'quiz' ? +f.questions : undefined, link: type === 'material' && f.link.trim() ? f.link.trim() : undefined,
      });
      toast({ text: `${meta.label} posted — ${c?.students ?? 0} students notified` });
      router.back();
    } catch { setFormErr('No internet connection. Your draft is still here — try again.'); }
    finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title={`New ${meta.label.toLowerCase()}`} back actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
          <T kind="caption" color={colors.textSecondary}>{c ? `${c.code} ${c.name} · ${c.section}` : ''}</T>
          {!!formErr && <Banner tone="error" title="Not posted" body={formErr} />}
          {type !== 'announcement' && <Field label="Title" value={f.title} onChangeText={set('title')} onBlur={blur('title')} placeholder={type === 'quiz' ? 'e.g. Quiz 5 — Fitts’s law' : type === 'material' ? 'e.g. Lecture 13 slides' : 'e.g. Assignment 3 — Heuristic evaluation'} error={errs.title} />}
          <Field label={type === 'announcement' ? 'Announcement' : type === 'material' ? 'Description (optional)' : 'Instructions (optional)'} value={f.details} onChangeText={set('details')} onBlur={blur('details')}
            placeholder={type === 'announcement' ? 'Share something with your class…' : 'What should students do?'} multiline error={errs.details} />
          {needsDue && (
            <>
              <Row gap={10} style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}><Field label="Due date" value={f.date} onChangeText={set('date')} onBlur={blur('date')} placeholder="Wed 9 Dec" error={errs.date} /></View>
                <View style={{ flex: 1 }}><Field label="Due time" value={f.time} onChangeText={set('time')} onBlur={blur('time')} placeholder="11:59 PM" error={errs.time} /></View>
              </Row>
              <Row gap={8}>{['Mon 7 Dec', 'Wed 9 Dec', 'Fri 11 Dec'].map((d) => <Chip key={d} label={d} selected={f.date === d} onPress={() => set('date')(d)} />)}</Row>
              <Field label="Points" value={f.points} onChangeText={set('points')} onBlur={blur('points')} keyboardType="number-pad" error={errs.points} />
            </>
          )}
          {type === 'quiz' && (
            <Row gap={10} style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}><Field label="Time limit (min)" value={f.duration} onChangeText={set('duration')} onBlur={blur('duration')} keyboardType="number-pad" error={errs.duration} /></View>
              <View style={{ flex: 1 }}><Field label="Questions" value={f.questions} onChangeText={set('questions')} onBlur={blur('questions')} keyboardType="number-pad" error={errs.questions} /></View>
            </Row>
          )}
          {type === 'material' && <Field label="Attachment or link (optional)" value={f.link} onChangeText={set('link')} placeholder="e.g. lecture13-slides.pdf" autoCapitalize="none" />}
          <T kind="caption" color={colors.textSecondary}>Posting notifies all {c?.students ?? 0} students in this class.</T>
        </ScrollView>
        <StickyBar>
          <Button kind="secondary" label="Cancel" onPress={() => (dirty ? setDiscard(true) : router.back())} style={{ flex: 1 }} />
          <Button label="Post" onPress={post} loading={busy} style={{ flex: 1 }} />
        </StickyBar>
      </KeyboardAvoidingView>
      <Dialog visible={discard} title="Discard this draft?" body="What you typed will be lost." confirmLabel="Discard" danger onCancel={() => setDiscard(false)} onConfirm={() => { setDiscard(false); router.back(); }} />
    </SafeAreaView>
  );
}

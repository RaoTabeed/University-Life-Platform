import { useEffect, useMemo, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Chip, Dialog, EmptyState, Field, Row, SelectField, StickyBar, T, TopBar } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { Session, upcomingSessions } from '@/data/mock';
import { colors, space } from '@/theme';

const REASONS = ['Teacher unwell', 'Public holiday', 'Clash with an exam'];
const sessionLabel = (s: Session) => `${s.date} · ${s.time} · ${s.room}`;

// Teacher: cancel one class session (from Teacher Home or a course page).
// Choose a session, give students a reason, confirm (risky: it alerts every student), then Undo from the toast.
export default function CancelClass() {
  const { course } = useLocalSearchParams<{ course?: string }>();
  const { courses, cancellations, cancelClass, undoCancel, timetable } = useApp();
  const toast = useToast();
  const [courseId, setCourseId] = useState(course ?? courses[0]?.id ?? '');
  const [pick, setPick] = useState('');
  const [reason, setReason] = useState('');
  const [errs, setErrs] = useState<{ pick?: string; reason?: string }>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [leave, setLeave] = useState(false);

  const c = courses.find((x) => x.id === courseId);
  const courseLabel = (id: string) => { const k = courses.find((x) => x.id === id); return k ? `${k.code} ${k.name}` : ''; };
  // Sessions already cancelled are not offered again.
  const sessions = useMemo(() => (c ? upcomingSessions(c.code, 14, timetable).filter((s) => !cancellations.some((x) => x.courseId === c.id && x.date === s.date && x.time === s.time)) : []), [c, cancellations, timetable]);
  const session = sessions.find((s) => sessionLabel(s) === pick);
  const dirty = !!pick || !!reason.trim();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (dirty && !busy) { setLeave(true); return true; } return false; });
    return () => sub.remove();
  }, [dirty, busy]);

  const checkReason = (v: string) => {
    const t = v.trim();
    if (t.length < 5) return 'Tell students why (at least 5 characters).';
    if (t.length > 150) return `Keep it short — ${t.length} of 150 characters.`;
  };
  const review = () => {
    const e = { pick: session ? undefined : 'Choose the class you want to cancel.', reason: checkReason(reason) };
    setErrs(e);
    if (!e.pick && !e.reason) setConfirm(true);
  };
  const submit = async () => {
    if (!c || !session) return;
    setConfirm(false); setBusy(true); setFormErr('');
    try {
      const x = await cancelClass(c.id, session, reason.trim());
      toast({ text: `Class cancelled — ${c.students} students notified`, action: { label: 'Undo', onPress: () => undoCancel(x) } });
      router.back();
    } catch (e) {
      setFormErr(isOffline(e) ? 'No internet connection. Nothing was sent to students — your choices are still here, try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title="Cancel a class" back onBack={() => (dirty ? setLeave(true) : router.back())} actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
          {!!formErr && <Banner tone="error" title="Class not cancelled" body={formErr} />}
          <SelectField label="Course" icon="book" value={courseLabel(courseId)} options={courses.map((k) => `${k.code} ${k.name}`)}
            onChange={(v) => { const k = courses.find((x) => `${x.code} ${x.name}` === v); if (k && k.id !== courseId) { setCourseId(k.id); setPick(''); setErrs({}); } }} />
          {!c ? (
            <EmptyState icon="book" title="No courses yet" body="Create a course before you can cancel its classes." actionLabel="New course" onAction={() => router.replace('/new-course')} />
          ) : sessions.length === 0 ? (
            <EmptyState icon="calendar" title="No classes to cancel" body={`${c.code} has no classes on the timetable in the next two weeks.`} />
          ) : (
            <>
              <SelectField label="Class" icon="calendar" value={pick} options={sessions.map(sessionLabel)} onChange={(v) => { setPick(v); setErrs((e) => ({ ...e, pick: undefined })); }}
                sheetTitle={`Which ${c.code} class?`} error={errs.pick} />
              {/* Quick reasons sit above the box so an error appearing under it can't shift them mid-tap. */}
              <View style={{ gap: space.s }}>
                <T kind="caption" color={colors.textSecondary}>Quick reasons</T>
                <Row gap={8} style={{ flexWrap: 'wrap' }}>{REASONS.map((r) => <Chip key={r} label={r} selected={reason === r} onPress={() => { setReason(r); setErrs((e) => ({ ...e, reason: undefined })); }} />)}</Row>
                <Field label="Reason for students" value={reason} onChangeText={(v) => { setReason(v); setErrs((e) => ({ ...e, reason: undefined })); }}
                  onBlur={() => reason && setErrs((e) => ({ ...e, reason: checkReason(reason) }))} placeholder="e.g. I am at a conference; a make-up class will be announced"
                  multiline error={errs.reason} help="Shown to students with the alert. Up to 150 characters." />
              </View>
              <Banner tone="info" title={`All ${c.students} students get one alert`} body="Cancellations are urgent, so the alert is sent even during their quiet hours. The class stays on their calendar marked “Cancelled”." />
            </>
          )}
        </ScrollView>
        <StickyBar>
          <Button label="Cancel class" onPress={review} loading={busy} disabled={!c || sessions.length === 0} style={[{ flex: 1 }, c && sessions.length > 0 && !busy ? { backgroundColor: colors.error } : null]} />
        </StickyBar>
      </KeyboardAvoidingView>
      <Dialog visible={confirm} title="Cancel this class?" body={c && session ? `${c.code} ${c.name}\n${session.date}, ${session.time} in ${session.room}\n\n${c.students} students will be alerted now. You can undo for a few seconds afterwards.` : ''}
        confirmLabel="Yes, cancel class" cancelLabel="Keep class" danger onCancel={() => setConfirm(false)} onConfirm={submit} />
      <Dialog visible={leave} title="Discard changes?" body="The class has not been cancelled. What you entered will be lost." confirmLabel="Discard" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }} />
    </SafeAreaView>
  );
}

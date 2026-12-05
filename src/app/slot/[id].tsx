import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Card, Dialog, EmptyState, Row, SelectField, Skeleton, StickyBar, T, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { DAY_NAMES, ROOMS, SLOT_TIMES, slotProblem } from '@/data/mock';
import { colors, space } from '@/theme';

const WEEKDAYS = [1, 2, 3, 4, 5];

// Edit a timetable slot: move one weekly class. States: loading, not found, unchanged (Save disabled), invalid (room or section clash,
// shown inline as you choose), confirm, saving, save error (choices kept), saved with Undo.
export default function EditSlot() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { timetable, updateSlot, undoSlot } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 400); return () => clearTimeout(t); }, []);
  const slot = timetable.find((s) => s.id === id);
  const [day, setDay] = useState(slot?.day ?? 1);
  const [time, setTime] = useState(slot?.time ?? '');
  const [room, setRoom] = useState(slot?.room ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [leave, setLeave] = useState(false);
  const changed = !!slot && (day !== slot.day || time !== slot.time || room !== slot.room);
  const problem = slot && changed ? slotProblem({ id: slot.id, day, time, room }, timetable) : undefined;
  const roomClash = !!problem && problem.startsWith(room);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (changed && !busy) { setLeave(true); return true; } return busy; });
    return () => sub.remove();
  }, [changed, busy]);

  const shell = (body: React.ReactNode) => <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><TopBar title="Change class" back actions={false} /><View style={{ padding: space.l }}>{body}</View></SafeAreaView>;
  if (loading) return shell(<Skeleton lines={2} message="Loading class…" />);
  if (!slot) return shell(<EmptyState icon="calendar" title="Class not found" body="It may have been removed from the timetable." actionLabel="Back" onAction={() => router.back()} />);

  const save = async () => {
    setConfirm(false); setBusy(true); setErr('');
    try {
      const x = await updateSlot(slot.id, { day, time, room });
      toast({ text: `${slot.title.split(' ')[0]} moved — students and teacher notified`, action: { label: 'Undo', onPress: () => undoSlot(x) } });
      router.back();
    } catch (e) {
      setErr(isOffline(e) ? 'No internet connection. The timetable was not changed and nobody was told. Your choices are still here — try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="Change class" back onBack={() => (busy ? undefined : changed ? setLeave(true) : router.back())} actions={false} />
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }}>
        <T kind="caption" color={colors.textSecondary}>BCS-5E · weekly class</T>
        <T kind="h1">{slot.title}</T>
        <Card style={{ gap: 4 }}>
          <T kind="overline" color={colors.textSecondary}>NOW</T>
          <Row gap={10}><Icon name="clock" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{DAY_NAMES[slot.day]}, {slot.time} · {slot.room}</T></Row>
        </Card>
        {!!err && <Banner tone="error" title="Timetable not changed" body={err} />}
        <SelectField label="Day" value={DAY_NAMES[day]} options={WEEKDAYS.map((d) => DAY_NAMES[d])} onChange={(v) => { setDay(DAY_NAMES.indexOf(v)); setErr(''); }} icon="calendar" disabled={busy}
          error={problem && !roomClash ? problem : undefined} />
        <SelectField label="Start time" value={time} options={SLOT_TIMES} onChange={(v) => { setTime(v); setErr(''); }} disabled={busy} />
        <SelectField label="Room" value={room} options={ROOMS} onChange={(v) => { setRoom(v); setErr(''); }} icon="pin" disabled={busy} error={roomClash ? problem : undefined} />
        <Banner tone="info" title="Who is told" body="All students in BCS-5E and the course teacher get one alert, and their calendars update straight away. Classes last 90 minutes." />
      </ScrollView>
      <StickyBar>
        <Button label={changed ? 'Save change' : 'No changes yet'} icon={changed ? 'check' : undefined} onPress={() => setConfirm(true)} disabled={!changed || !!problem} loading={busy} style={{ flex: 1 }}
          accessibilityHint={problem ? 'Fix the clash first' : !changed ? 'Change the day, time or room first' : undefined} />
      </StickyBar>
      <Dialog visible={confirm} title="Change this class?" confirmLabel="Save and notify" cancelLabel="Not yet" onCancel={() => setConfirm(false)} onConfirm={save}
        body={`${slot.title}\n\nFrom: ${DAY_NAMES[slot.day]} ${slot.time}, ${slot.room}\nTo: ${DAY_NAMES[day]} ${time}, ${room}\n\nStudents and the teacher are told straight away.`} />
      <Dialog visible={leave} title="Discard this change?" body="The timetable stays as it is." confirmLabel="Discard" cancelLabel="Keep editing" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }} />
    </SafeAreaView>
  );
}

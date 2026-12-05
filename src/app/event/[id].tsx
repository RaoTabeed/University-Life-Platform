import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Rect } from 'react-native-svg';
import { Banner, BottomSheet, Button, Card, Chip, Dialog, EmptyState, Row, Screen, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon, IconName } from '@/components/Icon';
import { EVENT_STATUS } from '@/components/screens';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { clashLabel, SOCIETIES } from '@/data/mock';
import { colors, font, space } from '@/theme';

function Info({ icon, text }: { icon: IconName; text: string }) {
  return <Row gap={10}><Icon name={icon} size={18} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{text}</T></Row>;
}
function QR({ seed }: { seed: string }) {
  const cells = Array.from({ length: 121 }, (_, i) => ((i * 7 + seed.charCodeAt(i % seed.length)) % 3 === 0));
  return (
    <Svg width={88} height={88} viewBox="0 0 11 11" accessibilityLabel="Ticket QR code">
      {cells.map((on, i) => on ? <Rect key={i} x={i % 11} y={Math.floor(i / 11)} width={1} height={1} fill={colors.text} /> : null)}
      {[[0, 0], [8, 0], [0, 8]].map(([x, y]) => <Rect key={`${x}${y}`} x={x} y={y} width={3} height={3} fill="none" stroke={colors.text} strokeWidth={0.6} />)}
    </Svg>
  );
}

// Event details: clash check shown on the page, then a confirmation bottom sheet with reminders.
// The same page adapts to the role: students register, the society's admin manages it, the University Head reviews it.
export default function EventDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, registered, register, cancelRegistration, user } = useApp();
  const toast = useToast();
  const e = events.find((x) => x.id === id);
  const [sheet, setSheet] = useState(false);
  const [reminders, setReminders] = useState<string[]>(['1 day', '1 hour']);
  const [busy, setBusy] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [cancelAsk, setCancelAsk] = useState(false);

  if (!e) return <Screen><TopBar title="Event details" back actions={false} /><EmptyState icon="ticket" title="Event not found" body="It may have been removed by the organiser." actionLabel="Back to events" onAction={() => router.replace('/events')} /></Screen>;

  const role = user?.role;
  const isOwner = role === 'organiser' && user?.society === e.society;
  // Only the owner and the University Head may see an event before it is approved.
  if (e.status !== 'approved' && !isOwner && !(role === 'head' && e.status !== 'draft')) {
    return <Screen><TopBar title="Event details" back actions={false} /><EmptyState icon="ticket" title="This event isn’t open yet" body="It will appear in Events once Student Affairs approves it." actionLabel="See upcoming events" onAction={() => router.replace('/events')} /></Screen>;
  }

  const mine = registered[e.id];
  const isStudent = role === 'student';
  const full = e.seatsLeft === 0 && !mine;
  const taken = e.capacity - e.seatsLeft;
  const society = SOCIETIES.find((s) => s.name === e.society);
  const toggle = (r: string) => setReminders((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
  const confirm = async () => {
    setBusy(true); setSheetError('');
    try { const t = await register(e.id, reminders); setSheet(false); toast({ text: `Registered — ticket ${t} saved`, action: { label: 'Undo', onPress: () => cancelRegistration(e.id) } }); }
    catch (err) { setSheetError(isOffline(err) ? 'No internet connection. Your choices are kept — try again.' : (err as Error).message); }
    finally { setBusy(false); }
  };

  let footer;
  if (isStudent && !mine && e.status === 'approved') footer = (
    <StickyBar>
      <Button kind="secondary" label="Add to calendar" onPress={() => toast({ text: 'Added to your calendar' })} style={{ flex: 1, paddingHorizontal: 8 }} />
      <Button label={full ? 'Event full' : 'Register'} disabled={full} onPress={() => setSheet(true)} style={{ flex: 1 }} accessibilityHint="Opens a confirmation sheet" />
    </StickyBar>
  );
  else if (isOwner && (e.status === 'draft' || e.status === 'rejected')) footer = (
    <StickyBar><Button icon="edit" label={e.status === 'draft' ? 'Continue editing' : 'Edit and send again'} onPress={() => router.push(`/new-event?id=${e.id}`)} style={{ flex: 1 }} /></StickyBar>
  );
  else if (role === 'head' && e.status === 'pending') footer = (
    <StickyBar><Button icon="shield" label="Review this request" onPress={() => router.push(`/review/${e.id}`)} style={{ flex: 1 }} /></StickyBar>
  );

  return (
    <Screen footer={footer}>
      <TopBar title="Event details" back actions={false} />
      <Pressable accessibilityRole="link" disabled={!society} onPress={() => society && router.push(`/society/${society.id}`)} hitSlop={8}>
        <T kind="caption" color={colors.primary} style={{ fontFamily: font.semibold }}>Societies › {e.society}</T>
      </Pressable>
      <T kind="h1">{e.title}</T>
      {e.status !== 'approved' && <Tag tone={EVENT_STATUS[e.status].tone} label={EVENT_STATUS[e.status].label} />}
      <Card style={{ gap: 10 }}>
        <Info icon="calendar" text={e.date === 'Not set' ? `Time not chosen yet · ${e.duration}` : `${e.date} · ${e.time} · ${e.duration}`} />
        <Info icon="pin" text={e.venue} />
        {e.deadline !== '—' && <Info icon="clock" text={`Register by ${e.deadline}`} />}
        <Info icon="seat" text={e.status === 'approved' ? `${e.seatsLeft} of ${e.capacity} seats left` : `${e.capacity} seats`} />
      </Card>

      {(isOwner || role === 'head') && e.status === 'approved' && (
        <Card style={{ gap: 8 }}>
          <Row><T kind="title" style={{ flex: 1 }}>Registrations</T><T kind="title" color={colors.primary}>{taken} / {e.capacity}</T></Row>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.primaryTint, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round((taken / e.capacity) * 100)}%`, height: '100%', backgroundColor: colors.primary }} />
          </View>
          <T kind="caption" color={colors.textSecondary}>{e.seatsLeft === 0 ? 'Full — registration has closed.' : `${e.seatsLeft} seats still free.`}</T>
        </Card>
      )}
      {isOwner && e.status === 'draft' && <Banner tone="info" title="Only you can see this draft" body="Finish the details and choose times, then send it to Student Affairs for approval." />}
      {isOwner && e.status === 'pending' && <Banner tone="info" title="Waiting for Student Affairs" body={`Sent on ${e.submittedOn}. You’ll get a notification when they decide.`} />}
      {e.status === 'rejected' && e.rejectReason && <Banner tone="error" title="Why it was not approved" body={e.rejectReason} />}
      {(isOwner || role === 'head') && e.status !== 'approved' && !!e.options?.length && (
        <Card style={{ gap: 8 }}>
          <T kind="title">Suggested times</T>
          {e.options.map((o) => {
            const preferred = o.date === e.date && o.time === e.time;
            return (
              <Row key={o.date + o.time} gap={10}>
                <Icon name={preferred ? 'checkCircle' : 'calendar'} size={18} color={preferred ? colors.primary : colors.textSecondary} />
                <T kind="body" style={{ flex: 1 }}>{o.date}, {o.time}{preferred ? ' (preferred)' : ''}</T>
                <T kind="caption" color={colors.textSecondary}>{clashLabel(o.clashes)}</T>
              </Row>
            );
          })}
        </Card>
      )}

      {mine ? (
        <Card style={{ borderWidth: 2, borderColor: colors.success, gap: 10 }}>
          <Row><Tag tone="success" label="Registered" /><T kind="caption" color={colors.textSecondary}>Reminders: {mine.reminders.join(', ') || 'none'}</T></Row>
          <Row style={{ alignItems: 'center' }}>
            <QR seed={mine.ticket} />
            <View style={{ flex: 1, gap: 2 }}><T kind="overline" color={colors.textSecondary}>YOUR TICKET</T><T kind="h2">{mine.ticket}</T><T kind="caption" color={colors.textSecondary}>Show this QR code at the door, or read the number aloud.</T></View>
          </Row>
          <Button kind="text" label="Cancel registration" onPress={() => setCancelAsk(true)} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
        </Card>
      ) : isStudent && (e.clash ? <Banner title="Clash check: 1 possible clash" body={`${e.clash}. You can still register.`} /> : <Banner tone="success" title="Clash check: no clash" body="Nothing in your timetable, quizzes or deadlines at this time." />)}
      {full && isStudent && <Banner tone="error" title="This event is full" body="Registration closed because all seats are taken." />}
      <T kind="title" style={{ marginTop: space.s }}>About</T>
      <T kind="body" color={colors.textSecondary}>{e.about}</T>
      <T kind="caption" color={colors.textSecondary}>Audience: {e.audience}</T>

      <BottomSheet visible={sheet} onClose={() => !busy && setSheet(false)} title="Confirm registration">
        <View style={{ gap: space.m }}>
          {e.clash ? <Banner title="1 possible clash" body={e.clash} /> : <Banner tone="success" title="No clash" body="You’re free at this time." />}
          {!!sheetError && <Banner tone="error" title="Couldn’t register" body={sheetError} />}
          <T kind="title">Remind me</T>
          <Row gap={8}>{['1 week', '1 day', '1 hour'].map((r) => <Chip key={r} label={r} selected={reminders.includes(r)} onPress={() => toggle(r)} />)}</Row>
          <Button label={e.clash ? 'Register anyway' : 'Register'} onPress={confirm} loading={busy} full />
          <Button kind="text" label="Go back" onPress={() => setSheet(false)} disabled={busy} />
        </View>
      </BottomSheet>
      <Dialog visible={cancelAsk} title="Cancel registration?" body="Your seat will be given to someone else. You can register again while seats are left." confirmLabel="Cancel registration" danger
        onCancel={() => setCancelAsk(false)} onConfirm={() => { setCancelAsk(false); cancelRegistration(e.id); toast({ text: 'Registration cancelled', tone: 'info' }); }} />
    </Screen>
  );
}

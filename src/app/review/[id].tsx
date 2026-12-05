import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Banner, Button, Card, Dialog, EmptyState, Field, Row, Screen, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon, IconName } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { clashLabel } from '@/data/mock';
import { colors, space } from '@/theme';

const Info = ({ icon, text }: { icon: IconName; text: string }) => <Row gap={10}><Icon name={icon} size={18} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{text}</T></Row>;

// University Head reviews one event and approves or rejects it (reject needs a reason).
export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, decide } = useApp();
  const toast = useToast();
  const e = events.find((x) => x.id === id);
  const [ask, setAsk] = useState<null | 'approve' | 'reject'>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!e) return <Screen><TopBar title="Review event" back actions={false} /><EmptyState title="Request not found" body="It may have been withdrawn." /></Screen>;
  const go = async (d: 'approved' | 'rejected') => {
    setAsk(null); setBusy(true); setErr('');
    try { await decide(e.id, d, d === 'rejected' ? reason.trim() : undefined); toast({ text: d === 'approved' ? `Approved — ${e.society} has been notified` : 'Rejected — the reason was sent to the organiser' }); router.back(); }
    catch (x) { setErr(isOffline(x) ? 'No internet connection. Your decision was not saved — try again.' : (x as Error).message); }
    finally { setBusy(false); }
  };
  const tooShort = reason.trim().length < 10;
  return (
    <Screen footer={e.status === 'pending' ? (
      <StickyBar>
        <Button kind="secondary" label="Reject" onPress={() => setAsk('reject')} disabled={busy} style={{ flex: 1, borderColor: colors.error }} />
        <Button label="Approve" onPress={() => setAsk('approve')} loading={busy} style={{ flex: 1 }} />
      </StickyBar>
    ) : undefined}>
      <TopBar title="Review event" back actions={false} />
      <T kind="caption" color={colors.textSecondary}>{e.society}{e.submittedBy ? ` · submitted by ${e.submittedBy}` : ''}</T>
      <T kind="h1">{e.title}</T>
      <Tag tone={e.status === 'pending' ? 'warning' : e.status === 'approved' ? 'success' : 'error'} label={e.status === 'pending' ? 'Waiting for your decision' : e.status === 'approved' ? 'Approved' : 'Rejected'} />
      {!!err && <Banner tone="error" title="Not saved" body={err} />}
      <Card style={{ gap: 10 }}>
        <Info icon="calendar" text={`${e.date} · ${e.time} · ${e.duration}`} />
        <Info icon="pin" text={e.venue} />
        <Info icon="users" text={`${e.audience} · ${e.capacity} seats`} />
        <Info icon="clock" text={`Registration closes ${e.deadline}`} />
      </Card>
      {typeof e.audienceClashes === 'number' && (e.audienceClashes > 10
        ? <Banner title={`${e.audienceClashes} students have a class or quiz at this time`} body="Counts only — names are never shown. Consider asking the organiser for another time." />
        : <Banner tone="success" title={`Only ${e.audienceClashes} students have a clash`} body="Counts only — names are never shown." />)}
      {(e.options?.length ?? 0) > 1 && (
        <Card style={{ gap: 8 }}>
          <T kind="title">Other times the organiser suggested</T>
          {e.options!.map((o) => {
            const preferred = o.date === e.date && o.time === e.time;
            return (
              <Row key={o.date + o.time} gap={10}>
                <Icon name={preferred ? 'checkCircle' : 'calendar'} size={18} color={preferred ? colors.primary : colors.textSecondary} />
                <T kind="body" style={{ flex: 1 }}>{o.date}, {o.time}{preferred ? ' (requested)' : ''}</T>
                <T kind="caption" color={colors.textSecondary}>{clashLabel(o.clashes)}</T>
              </Row>
            );
          })}
          <T kind="caption" color={colors.textSecondary}>If another time is better, reject with a reason that names it.</T>
        </Card>
      )}
      <T kind="title" style={{ marginTop: space.s }}>About</T>
      <T kind="body" color={colors.textSecondary}>{e.about}</T>
      {e.rejectReason && <Banner tone="error" title="Your reason" body={e.rejectReason} />}

      <Dialog visible={ask === 'approve'} title="Approve this event?" body={`${e.title} will be published to students and ${e.society} will be notified.`} confirmLabel="Approve" onCancel={() => setAsk(null)} onConfirm={() => go('approved')} />
      <Dialog visible={ask === 'reject'} title="Reject this event?" body="Tell the organiser why, so they can fix it and send it again." confirmLabel="Reject" danger confirmDisabled={tooShort}
        onCancel={() => setAsk(null)} onConfirm={() => go('rejected')}>
        <View style={{ marginTop: 4 }}>
          <Field label="Reason (required)" value={reason} onChangeText={setReason} placeholder="e.g. Hall A is booked for exams that day" multiline
            help={tooShort ? 'At least 10 characters.' : undefined} />
        </View>
      </Dialog>
    </Screen>
  );
}

import { useState } from 'react';
import { View } from 'react-native';
import { Banner, Button, Card, ChipRow, Dialog, EmptyState, ErrorState, Field, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { APP_STATUS } from '@/components/screens';
import { useToast } from '@/components/Toast';
import { isOffline, useApp, useLoader } from '@/store/app';
import { Application, RECRUITMENT, SOCIETIES } from '@/data/mock';
import { colors, font, space } from '@/theme';

const REASON_MAX = 150;
const FILTERS: Record<string, Application['status'] | null> = { Pending: 'pending', Accepted: 'accepted', 'Not selected': 'declined', All: null };

// Event Admin: review applications to the society's open roles.
// States: loading, error, empty per filter, places full (Accept disabled), confirm accept / decline (optional reason), offline save error.
export default function Applications() {
  const { user, applications, decideApplication } = useApp();
  const toast = useToast();
  const { loading, error, retry } = useLoader(() => true);
  const [filter, setFilter] = useState('Pending');
  const [acting, setActing] = useState<{ app: Application; decision: 'accepted' | 'declined' } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const society = SOCIETIES.find((s) => s.name === user?.society);
  const mine = applications.filter((a) => a.societyId === society?.id);
  const count = (st: Application['status']) => mine.filter((a) => a.status === st).length;
  const label = (k: string) => (k === 'Pending' ? `Pending (${count('pending')})` : k);
  const list = mine.filter((a) => !FILTERS[filter] || a.status === FILTERS[filter]);
  const roundOf = (a: Application) => RECRUITMENT.find((r) => r.id === a.roundId)!;
  const filled = (roundId: string) => mine.filter((a) => a.roundId === roundId && a.status === 'accepted').length;

  const decide = async () => {
    if (!acting) return;
    const { app, decision } = acting;
    if (reason.trim().length > REASON_MAX) return;
    setActing(null); setBusy(app.id); setErr('');
    try {
      await decideApplication(app.id, decision, reason.trim() || undefined);
      toast({ text: decision === 'accepted' ? `${app.name} accepted as ${roundOf(app).role} — they’ve been told` : `${app.name} not selected — they’ve been told`, tone: decision === 'accepted' ? 'success' : 'info' });
    } catch (e) {
      setErr(isOffline(e) ? `No internet connection. ${app.name}’s application is unchanged — try again.` : (e as Error).message);
    } finally { setBusy(''); setReason(''); }
  };

  return (
    <Screen>
      <TopBar title="Applications" back actions={false} />
      <T kind="caption" color={colors.textSecondary}>{user?.society} · recruitment</T>
      <T kind="h1">Applications</T>
      <ChipRow options={Object.keys(FILTERS).map(label)} value={label(filter)} onChange={(v) => { setFilter(v.startsWith('Pending') ? 'Pending' : v); setErr(''); }} />
      {!!err && <Banner tone="error" title="Not saved" body={err} />}
      {loading ? <Skeleton lines={3} message="Loading applications…" /> : error ? <ErrorState onRetry={retry} /> : list.length === 0 ? (
        <EmptyState icon="inbox" title={filter === 'Pending' ? 'No applications waiting' : `No ${filter.toLowerCase()} applications`}
          body={filter === 'Pending' ? 'You’ve answered everyone. New applications appear here and in Notifications.' : 'Applications you answer appear here.'}
          actionLabel={filter === 'All' ? undefined : 'Show all'} onAction={() => setFilter('All')} />
      ) : list.map((a) => {
        const r = roundOf(a);
        const full = filled(r.id) >= r.seats;
        const st = APP_STATUS[a.status];
        return (
          <Card key={a.id} style={{ gap: space.s }}>
            <Row gap={8} style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T kind="title">{a.name}</T>
                <T kind="caption" color={colors.textSecondary}>{a.rollNo} · sent {a.at}</T>
                <T kind="caption" style={{ fontFamily: font.semibold }}>Applied for {r.role}</T>
              </View>
              <Tag tone={st.tone} label={st.label} />
            </Row>
            <T kind="body">“{a.why}”</T>
            <Row gap={16} style={{ flexWrap: 'wrap' }}>
              <T kind="caption" color={colors.textSecondary}><T kind="caption" style={{ fontFamily: font.semibold }}>Time: </T>{a.hours}</T>
              <T kind="caption" color={colors.textSecondary}><T kind="caption" style={{ fontFamily: font.semibold }}>Mobile: </T>{a.phone}</T>
            </Row>
            {a.status === 'declined' && !!a.reason && <T kind="caption" color={colors.textSecondary}>Reason given: {a.reason}</T>}
            {a.status === 'pending' && (
              <>
                {full && <Banner tone="warning" title="All places filled" body={`${r.role} has ${r.seats} of ${r.seats} places accepted. Decline, or keep this application waiting.`} />}
                <Row gap={8}>
                  <Button kind="secondary" label="Decline" onPress={() => setActing({ app: a, decision: 'declined' })} disabled={!!busy} loading={busy === a.id} style={{ flex: 1 }} accessibilityHint={`Decline ${a.name}`} />
                  <Button label="Accept" icon="check" onPress={() => setActing({ app: a, decision: 'accepted' })} disabled={!!busy || full} style={{ flex: 1 }}
                    accessibilityHint={full ? 'All places are filled' : `Accept ${a.name}`} />
                </Row>
                <T kind="caption" color={colors.textSecondary}>{filled(r.id)} of {r.seats} places filled</T>
              </>
            )}
          </Card>
        );
      })}
      <Dialog visible={acting?.decision === 'accepted'} title={`Accept ${acting?.app.name}?`} confirmLabel="Accept" cancelLabel="Not yet" onCancel={() => setActing(null)} onConfirm={decide}
        body={acting ? `${acting.app.name} joins as ${roundOf(acting.app).role}. They get a notification straight away, so this can’t be taken back.` : ''} />
      <Dialog visible={acting?.decision === 'declined'} title={`Decline ${acting?.app.name}?`} confirmLabel="Decline" cancelLabel="Not yet" danger onCancel={() => { setActing(null); setReason(''); }} onConfirm={decide}
        confirmDisabled={reason.trim().length > REASON_MAX}
        body={acting ? `They get a notification straight away, so this can’t be taken back.` : ''}>
        <Field label="Reason for the student (optional)" value={reason} onChangeText={setReason} placeholder="e.g. All places were filled this round" multiline
          error={reason.trim().length > REASON_MAX ? `Keep it under ${REASON_MAX} characters (${reason.trim().length} now).` : undefined} help="Kind and short. Shown to the student." />
      </Dialog>
    </Screen>
  );
}

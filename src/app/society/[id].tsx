import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Banner, Button, Card, EmptyState, ErrorState, Row, Screen, Section, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { isOffline, useApp, useLoader } from '@/store/app';
import { isPastDue, RECRUITMENT, SOCIETIES } from '@/data/mock';
import { APP_STATUS } from '@/components/screens';
import { colors, font, space } from '@/theme';

// Society profile — about, contact, upcoming events, and Join for students.
export default function SocietyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, events, joined, setMembership, registered, applications } = useApp();
  const toast = useToast();
  const { loading, error, retry } = useLoader(() => true, id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const s = SOCIETIES.find((x) => x.id === id);
  if (!s) return <Screen><TopBar title="Society" back actions={false} /><EmptyState icon="groups" title="Society not found" body="It may have been renamed or closed." actionLabel="All societies" onAction={() => router.back()} /></Screen>;

  const isMember = joined.includes(s.id);
  const isAdmin = user?.role === 'organiser' && user.society === s.name;
  const upcoming = events.filter((e) => e.society === s.name && e.status === 'approved');
  const join = async () => {
    setBusy(true); setErr('');
    try {
      const nowMember = !isMember;
      await setMembership(s.id, nowMember);
      toast({ text: nowMember ? `You joined ${s.name}. You’ll hear about new events first.` : `You left ${s.name}.`, tone: nowMember ? 'success' : 'info',
        action: { label: 'Undo', onPress: () => { setMembership(s.id, !nowMember).catch(() => {}); } } });
    } catch (x) { setErr(isOffline(x) ? 'No internet connection. Try again.' : (x as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <Screen>
      <TopBar title="Society" back actions={false} />
      <View style={{ backgroundColor: s.colour, borderRadius: 12, padding: space.l, gap: 4 }}>
        <Icon name="groups" size={28} color="#fff" />
        <T kind="h1" color="#fff">{s.name}</T>
        <T kind="caption" color="#E8EEF8">{s.meta}</T>
        <T kind="caption" color="#E8EEF8">{s.members + (isMember ? 1 : 0)} members</T>
      </View>
      {isAdmin ? <Banner tone="info" title="This is your society" body="This is how students see your page." />
        : user?.role === 'student' && (
          <Row gap={10}>
            {isMember && <Tag tone="success" label="Member" />}
            <Button kind={isMember ? 'secondary' : 'primary'} label={isMember ? 'Leave society' : 'Join society'} icon={isMember ? undefined : 'plus'} onPress={join} loading={busy} style={{ flex: 1 }} />
          </Row>
        )}
      {!!err && <Banner tone="error" title="Not saved" body={err} />}
      <T kind="title" style={{ marginTop: space.s }}>About</T>
      <T kind="body" color={colors.textSecondary}>{s.about}</T>
      <Card style={{ gap: 8 }}>
        <Row gap={10}><Icon name="person" size={18} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>Led by {s.lead}</T></Row>
        <Row gap={10}><Icon name="megaphone" size={18} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{s.email}</T></Row>
      </Card>
      {(() => {
        // Recruitment: open roles first; closed ones stay visible with their closing date.
        const rounds = RECRUITMENT.filter((r) => r.societyId === s.id).sort((a, b) => Number(isPastDue(a.closes)) - Number(isPastDue(b.closes)));
        const waiting = applications.filter((a) => a.societyId === s.id && a.status === 'pending').length;
        return (
          <Section title="Recruitment" action={isAdmin && rounds.length > 0 ? <Button kind="text" label={`Applications (${waiting})`} onPress={() => router.push('/applications')} /> : undefined}>
            {rounds.length === 0 ? (
              <EmptyState icon="groups" title="Not recruiting right now" body={isAdmin ? 'Open roles you add appear here.' : 'Join the society to hear when new roles open.'} />
            ) : rounds.map((r) => {
              const closed = isPastDue(r.closes);
              const mine = applications.find((a) => a.roundId === r.id && a.userId === user?.id);
              const tag = mine ? APP_STATUS[mine.status] : closed ? { tone: 'neutral' as const, label: 'Closed' } : { tone: 'info' as const, label: 'Open' };
              const canOpen = user?.role === 'student';
              return (
                <Card key={r.id} onPress={canOpen ? () => router.push(`/apply/${r.id}`) : undefined}
                  accessibilityLabel={`${r.role}. ${tag.label}. ${closed ? 'Closed' : 'Closes'} ${r.closes}${canOpen ? mine ? '. View your application' : closed ? '' : '. Apply' : ''}`}>
                  <Row style={{ alignItems: 'flex-start' }}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Row gap={8} style={{ flexWrap: 'wrap' }}><Tag tone={tag.tone} label={tag.label} /><T kind="caption" color={colors.textSecondary}>{r.seats} places</T></Row>
                      <T kind="title">{r.role}</T>
                      <T kind="caption" color={colors.textSecondary} numberOfLines={2}>{r.about}</T>
                      <T kind="caption" color={closed ? colors.textSecondary : colors.text}>{closed ? 'Closed' : 'Closes'} {r.closes}</T>
                      {canOpen && !mine && !closed && <T kind="caption" color={colors.primary} style={{ fontFamily: font.semibold }}>Apply →</T>}
                    </View>
                    {canOpen && <Icon name="chevron" size={18} />}
                  </Row>
                </Card>
              );
            })}
          </Section>
        );
      })()}
      <Section title={`Upcoming events (${upcoming.length})`} action={upcoming.length > 0 ? <Button kind="text" label="See all" onPress={() => router.push(`/events?society=${encodeURIComponent(s.name)}`)} /> : undefined}>
        {loading ? <Skeleton lines={2} message="Loading events…" /> : error ? <ErrorState onRetry={retry} /> : upcoming.length === 0 ? (
          <EmptyState icon="ticket" title="No upcoming events" body={isAdmin ? 'Create an event — it appears here once it is approved.' : 'Join the society to hear about new events first.'}
            actionLabel={isAdmin ? 'Create event' : undefined} onAction={isAdmin ? () => router.push('/new-event') : undefined} />
        ) : upcoming.map((e) => (
          <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityLabel={`${e.title}, ${e.date}`}>
            <View style={{ gap: 4 }}>
              <T kind="title">{e.title}</T>
              <T kind="caption" color={colors.textSecondary}>{e.date} · {e.time} · {e.venue}</T>
              <Row gap={6}>
                {registered[e.id] ? <Tag tone="success" label="Registered" /> : e.seatsLeft === 0 ? <Tag tone="error" label="Full" /> : <Tag tone="info" label={`${e.seatsLeft} seats left`} />}
              </Row>
            </View>
          </Card>
        ))}
      </Section>
    </Screen>
  );
}

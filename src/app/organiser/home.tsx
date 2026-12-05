import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Banner, Button, Card, ChipRow, EmptyState, ErrorState, IconBox, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { EVENT_STATUS } from '@/components/screens';
import { useApp, useLoader } from '@/store/app';
import { SOCIETIES } from '@/data/mock';
import { colors } from '@/theme';

const FILTER: Record<string, string> = { Approved: 'approved', Pending: 'pending', Drafts: 'draft', 'Not approved': 'rejected' };

// Event Admin Home: the society's events and their approval status.
export default function OrganiserHome() {
  const { user, unread, events, applications } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const [filter, setFilter] = useState('All');
  const mine = events.filter((e) => e.society === user?.society);
  const list = mine.filter((e) => filter === 'All' || e.status === FILTER[filter]);
  const count = (s: string) => mine.filter((e) => e.status === s).length;
  const rejected = mine.filter((e) => e.status === 'rejected');
  const society = SOCIETIES.find((s) => s.name === user?.society);

  return (
    <Screen>
      <TopBar title="My society" unread={unread} />
      <T kind="caption" color={colors.textSecondary}>Event Admin · {user?.name}</T>
      <T kind="h1">{user?.society}</T>
      <Row gap={10}>
        {([['Approved', count('approved'), colors.success], ['Pending', count('pending'), colors.warningText], ['Drafts', count('draft'), colors.textSecondary]] as const).map(([l, n, c]) => (
          <Card key={l} onPress={() => setFilter(l)} accessibilityLabel={`${n} ${l}, show them`} style={{ flex: 1, padding: 12, gap: 2 }}>
            <T kind="h1" color={c}>{n}</T><T kind="caption" color={colors.textSecondary}>{l}</T>
          </Card>
        ))}
      </Row>
      {rejected.length > 0 && (
        <Banner tone="error" title={`${rejected.length} event${rejected.length > 1 ? 's' : ''} need${rejected.length > 1 ? '' : 's'} changes`} body="Student Affairs gave a reason. Edit and send again."
          action={<Button kind="text" label="Show them" onPress={() => setFilter('Not approved')} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />} />
      )}
      <Button label="Create event" icon="plus" onPress={() => router.push('/new-event')} full accessibilityHint="Opens a 3-step form" />
      {(() => {
        const waiting = applications.filter((a) => a.societyId === society?.id && a.status === 'pending').length;
        return (
          <Card onPress={() => router.push('/applications')} accessibilityLabel={`Recruitment applications, ${waiting} waiting`}>
            <Row>
              <IconBox name="users" />
              <View style={{ flex: 1, gap: 2 }}><T kind="title">Recruitment applications</T><T kind="caption" color={colors.textSecondary}>{waiting ? `${waiting} waiting for your reply` : 'No applications waiting'}</T></View>
              {waiting > 0 && <Tag tone="warning" label={`${waiting} new`} />}
              <Icon name="chevron" size={18} />
            </Row>
          </Card>
        );
      })()}
      {society && <Button kind="text" label="View public society page" onPress={() => router.push(`/society/${society.id}`)} />}
      <ChipRow options={['All', 'Approved', 'Pending', 'Drafts', 'Not approved']} value={filter} onChange={setFilter} />
      {loading ? <Skeleton lines={3} message="Loading your events…" /> : error ? <ErrorState onRetry={retry} /> : list.length === 0 ? (
        filter === 'All'
          ? <EmptyState icon="ticket" title="No events yet" body="Create your first event. It goes to Student Affairs for approval." actionLabel="Create event" onAction={() => router.push('/new-event')} />
          : <EmptyState icon="ticket" title={`No ${filter.toLowerCase()} events`} body="Events you create appear here with their approval status." actionLabel="Show all" onAction={() => setFilter('All')} />
      ) : list.map((e) => {
        const st = EVENT_STATUS[e.status];
        return (
          <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityLabel={`${e.title}, ${st.label}`}>
            <View style={{ gap: 4 }}>
              <Tag tone={st.tone} label={st.label} />
              <T kind="title">{e.title}</T>
              <T kind="caption" color={colors.textSecondary}>{e.date === 'Not set' ? 'Time not chosen yet' : `${e.date} · ${e.time}`} · {e.venue}</T>
              {e.status === 'approved' && <T kind="caption" color={colors.textSecondary}>{e.capacity - e.seatsLeft} of {e.capacity} registered</T>}
              {e.status === 'rejected' && e.rejectReason && <T kind="caption" color={colors.error} numberOfLines={2}>Reason: {e.rejectReason}</T>}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

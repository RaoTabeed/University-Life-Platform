import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, ChipRow, EmptyState, ErrorState, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { useApp, useLoader } from '@/store/app';
import { colors } from '@/theme';

const TABS: Record<string, string> = { Pending: 'pending', Approved: 'approved', 'Not approved': 'rejected' };

// University Head Home: events waiting for approval.
export default function HeadHome() {
  const { user, unread, events } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const [filter, setFilter] = useState('Pending');
  const list = events.filter((e) => e.status === TABS[filter]);
  const pending = events.filter((e) => e.status === 'pending').length;
  return (
    <Screen>
      <TopBar title="Approvals" unread={unread} />
      <T kind="caption" color={colors.textSecondary}>{user?.title}</T>
      <T kind="h1">Good morning, {user?.name.replace('Dr. ', 'Dr ').split(' ').slice(0, 2).join(' ')}</T>
      <Row gap={10}>
        <Card onPress={() => setFilter('Pending')} accessibilityLabel={`${pending} waiting for you`} style={{ flex: 1, padding: 12, gap: 2, borderColor: colors.warningBorder, backgroundColor: colors.warningTint }}>
          <T kind="h1" color={colors.warningText}>{pending}</T><T kind="caption" color={colors.warningText}>Waiting for you</T>
        </Card>
        <Card onPress={() => setFilter('Approved')} accessibilityLabel="Approved this term" style={{ flex: 1, padding: 12, gap: 2 }}>
          <T kind="h1" color={colors.success}>{events.filter((e) => e.status === 'approved').length}</T><T kind="caption" color={colors.textSecondary}>Approved this term</T>
        </Card>
      </Row>
      <ChipRow options={Object.keys(TABS)} value={filter} onChange={setFilter} />
      {loading ? <Skeleton lines={3} message="Loading requests…" /> : error ? <ErrorState onRetry={retry} /> : list.length === 0 ? (
        <EmptyState icon="checkCircle" title={filter === 'Pending' ? 'No events waiting' : `No ${filter.toLowerCase()} events`} body={filter === 'Pending' ? 'You’ve reviewed every request. New ones will appear here.' : 'Decisions you make appear here.'} />
      ) : list.map((e) => (
        <Card key={e.id} onPress={() => router.push(e.status === 'pending' ? `/review/${e.id}` : `/event/${e.id}`)} accessibilityLabel={`${e.status === 'pending' ? 'Review' : 'Open'} ${e.title}`}>
          <View style={{ gap: 4 }}>
            <Row gap={8}><T kind="overline" color={colors.textSecondary} style={{ flex: 1 }}>{e.society.toUpperCase()}</T>{e.status === 'pending' && <Tag tone="warning" label="Review" />}</Row>
            <T kind="title">{e.title}</T>
            <T kind="caption" color={colors.textSecondary}>{e.date} · {e.time} · {e.venue}</T>
            {e.status === 'pending' && typeof e.audienceClashes === 'number' && (
              e.audienceClashes > 10 ? <Tag tone="warning" label={`${e.audienceClashes} students clash`} /> : <Tag tone="success" label={`${e.audienceClashes} students clash`} />
            )}
            {e.submittedBy && <T kind="caption" color={colors.textSecondary}>Submitted by {e.submittedBy} on {e.submittedOn}</T>}
          </View>
        </Card>
      ))}
    </Screen>
  );
}

import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Card, ChipRow, EmptyState, ErrorState, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { useApp, useLoader } from '@/store/app';
import { daysFromToday, SOCIETIES } from '@/data/mock';
import { colors } from '@/theme';

// Upcoming events list (only approved events are visible). Opened with ?society=… from a society page.
export default function Events() {
  const { society } = useLocalSearchParams<{ society?: string }>();
  const { events, registered, joined, user } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const isStudent = user?.role === 'student';
  const filters = isStudent ? ['All', 'No clash', 'My societies', 'Registered'] : ['All', 'This week'];
  const [filter, setFilter] = useState('All');
  const mySocieties = SOCIETIES.filter((s) => joined.includes(s.id)).map((s) => s.name);
  const list = events
    .filter((e) => e.status === 'approved' && (!society || e.society === society))
    .filter((e) => {
      if (filter === 'Registered') return !!registered[e.id];
      if (filter === 'No clash') return !e.clash && e.seatsLeft > 0;
      if (filter === 'My societies') return mySocieties.includes(e.society);
      if (filter === 'This week') return (daysFromToday(e.date) ?? 99) <= 7;
      return true;
    })
    .sort((a, b) => (daysFromToday(a.date) ?? 99) - (daysFromToday(b.date) ?? 99));

  const empty = filter === 'Registered' ? ['You haven’t registered yet', 'Open an event and tap Register — it will show up here.']
    : filter === 'My societies' ? ['No events from your societies', mySocieties.length ? 'Your societies have nothing coming up yet.' : 'Join a society to see its events here.']
    : ['No events match', 'Try another filter.'];

  return (
    <Screen>
      <TopBar title={society ? society : 'Upcoming events'} back actions={false} />
      {!!society && <T kind="caption" color={colors.textSecondary}>Upcoming events from this society</T>}
      <ChipRow options={filters} value={filter} onChange={setFilter} />
      {loading ? <Skeleton lines={3} message="Loading events…" /> : error ? <ErrorState onRetry={retry} /> : list.length === 0 ? (
        <EmptyState icon="ticket" title={empty[0]} body={empty[1]} actionLabel={filter === 'All' ? undefined : 'Show all events'} onAction={() => setFilter('All')} />
      ) : list.map((e) => {
        const days = daysFromToday(e.date);
        return (
          <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityLabel={`${e.title}, ${e.date}`} style={{ padding: 0, overflow: 'hidden' }}>
            <View style={{ height: 6, backgroundColor: SOCIETIES.find((s) => s.name === e.society)?.colour ?? colors.primary }} />
            <View style={{ padding: 14, gap: 4 }}>
              <T kind="overline" color={colors.textSecondary}>{e.society.toUpperCase()}</T>
              <T kind="title">{e.title}</T>
              <T kind="caption" color={colors.textSecondary}>{e.date}{days !== null && days <= 7 ? ` (in ${days} days)` : ''} · {e.time} · {e.venue}</T>
              <Row gap={6} style={{ marginTop: 4, flexWrap: 'wrap' }}>
                {registered[e.id] ? <Tag tone="success" label="Registered" /> : e.seatsLeft === 0 ? <Tag tone="error" label="Full" />
                  : isStudent ? (e.clash ? <Tag tone="warning" label="Possible clash" /> : <Tag tone="success" label="No clash" />) : null}
                <T kind="caption" color={colors.textSecondary}>{e.seatsLeft} of {e.capacity} seats left</T>
              </Row>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, ChipRow, EmptyState, ErrorState, IconBox, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useApp, useLoader } from '@/store/app';
import { isPastDue, RECRUITMENT, SOCIETIES } from '@/data/mock';
import { colors } from '@/theme';

// Societies: directory plus "See upcoming events", which opens the events list.
export default function Societies() {
  const { unread, joined, events } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const [filter, setFilter] = useState('All');
  const list = SOCIETIES.filter((s) => filter === 'All' || joined.includes(s.id));
  const upcoming = (name: string) => events.filter((e) => e.society === name && e.status === 'approved').length;
  return (
    <Screen>
      <TopBar title="Societies" unread={unread} />
      <T kind="h1">Explore societies</T>
      <T kind="caption" color={colors.textSecondary}>Find campus societies and their events.</T>
      <Button label="See upcoming events" icon="ticket" onPress={() => router.push('/events')} full />
      <ChipRow options={['All', `Joined (${joined.length})`]} value={filter === 'All' ? 'All' : `Joined (${joined.length})`} onChange={(v) => setFilter(v === 'All' ? 'All' : 'Joined')} />
      {loading ? <Skeleton lines={4} message="Loading societies…" /> : error ? <ErrorState onRetry={retry} /> : list.length === 0 ? (
        <EmptyState icon="groups" title="You haven’t joined a society yet" body="Open a society and tap Join to hear about its events first." actionLabel="Show all societies" onAction={() => setFilter('All')} />
      ) : list.map((s) => {
        const n = upcoming(s.name);
        return (
          <Card key={s.id} onPress={() => router.push(`/society/${s.id}`)} accessibilityLabel={`${s.name}${joined.includes(s.id) ? ', member' : ''}${RECRUITMENT.some((r) => r.societyId === s.id && !isPastDue(r.closes)) ? ', recruiting' : ''}`}>
            <Row>
              <IconBox name="groups" bg={s.colour + '1A'} fg={s.colour} />
              <View style={{ flex: 1, gap: 2 }}>
                <T kind="title">{s.name}</T>
                <T kind="caption" color={colors.textSecondary}>{s.meta} · {s.members + (joined.includes(s.id) ? 1 : 0)} members</T>
                <Row gap={6} style={{ marginTop: 2, flexWrap: 'wrap' }}>
                  {joined.includes(s.id) && <Tag tone="success" label="Member" />}
                  {RECRUITMENT.some((r) => r.societyId === s.id && !isPastDue(r.closes)) && <Tag tone="info" label="Recruiting" />}
                  <T kind="caption" color={colors.textSecondary}>{n === 0 ? 'No upcoming events' : `${n} upcoming event${n > 1 ? 's' : ''}`}</T>
                </Row>
              </View>
              <Icon name="chevron" size={18} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

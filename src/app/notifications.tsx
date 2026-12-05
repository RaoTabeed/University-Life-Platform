import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, ChipRow, EmptyState, ErrorState, IconBox, Row, Screen, Skeleton, T, TopBar } from '@/components/ui';
import { useApp, useLoader } from '@/store/app';
import { colors, font } from '@/theme';
import type { IconName } from '@/components/Icon';

const ICON: Record<string, [IconName, string, string]> = {
  Academic: ['book', colors.primaryTint, colors.primary], Deadlines: ['clock', colors.errorTint, colors.error],
  Societies: ['groups', colors.secondaryTint, colors.secondary], Approvals: ['shield', colors.warningTint, colors.warningText], Classes: ['book', colors.primaryTint, colors.primary],
};

// Notifications — shared by every role; categories depend on the role.
export default function Notifications() {
  const { notes, markRead, markAllRead, unread } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const cats = ['All', ...Array.from(new Set(notes.map((n) => n.category)))];
  const [filter, setFilter] = useState('All');
  const list = notes.filter((n) => filter === 'All' || n.category === filter);
  return (
    <Screen>
      <TopBar title="Notifications" back actions={false} />
      <Row><T kind="caption" color={colors.textSecondary} style={{ flex: 1 }}>{unread} unread</T><Button kind="text" label="Mark all as read" onPress={markAllRead} disabled={unread === 0} /></Row>
      <ChipRow options={[...cats, 'Archived']} value={filter} onChange={setFilter} />
      {loading ? <Skeleton lines={4} message="Loading notifications…" /> : error ? <ErrorState onRetry={retry} /> : list.length === 0 ? (
        <EmptyState icon="bell" title="You’re all caught up" body="Nothing in this category yet. We’ll notify you when something changes." actionLabel="Show all" onAction={() => setFilter('All')} />
      ) : list.map((n) => {
        const [ic, bg, fg] = ICON[n.category];
        return (
          <Card key={n.id} onPress={() => { markRead(n.id); if (n.link) router.push(n.link as never); }} accessibilityLabel={`${n.unread ? 'Unread. ' : ''}${n.title}. ${n.body}`}
            style={n.unread ? { borderColor: '#B8C6E0' } : undefined}>
            <Row style={{ alignItems: 'flex-start' }}>
              <IconBox name={ic} bg={bg} fg={fg} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row gap={8}><T kind="title" style={{ flex: 1, fontFamily: n.unread ? font.bold : font.semibold }}>{n.title}</T><T kind="caption" color={colors.textSecondary}>{n.time}</T></Row>
                <T kind="caption" color={colors.textSecondary}>{n.body}</T>
                <T kind="overline" color={fg}>{n.category.toUpperCase()}</T>
              </View>
              {n.unread && <View accessibilityLabel="Unread" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, marginTop: 6 }} />}
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}

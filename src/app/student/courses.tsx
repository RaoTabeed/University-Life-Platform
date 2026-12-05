import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, EmptyState, ErrorState, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useApp, useLoader } from '@/store/app';
import { daysFromToday } from '@/data/mock';
import { colors, space } from '@/theme';

// Student Courses — classes the student is enrolled in, with what is due next. Opens the course stream (read-only).
export default function Courses() {
  const { unread, courses } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  return (
    <Screen>
      <TopBar title="Courses" unread={unread} />
      <T kind="h1">My courses</T>
      <T kind="caption" color={colors.textSecondary}>Fall 2026 · BCS-5E</T>
      {loading ? <Skeleton lines={2} message="Loading your courses…" /> : error ? <ErrorState onRetry={retry} /> : courses.length === 0 ? (
        <EmptyState icon="book" title="No courses yet" body="Your courses appear here once your teachers set them up." />
      ) : courses.map((c) => {
        const next = c.items.filter((i) => i.due && (daysFromToday(i.due) ?? -1) >= 0).sort((a, b) => (daysFromToday(a.due!) ?? 0) - (daysFromToday(b.due!) ?? 0))[0];
        const fresh = c.items.filter((i) => i.posted.startsWith('Today') || i.posted === 'Just now').length;
        return (
          <Card key={c.id} onPress={() => router.push(`/course/${c.id}`)} accessibilityLabel={`${c.code} ${c.name}${fresh ? `, ${fresh} new` : ''}`} style={{ padding: 0, overflow: 'hidden' }}>
            <View style={{ backgroundColor: c.colour, padding: space.l, gap: 2 }}>
              <T kind="h2" color="#fff">{c.code} {c.name}</T>
              <T kind="caption" color="#E8EEF8">{c.section} · {c.room}</T>
            </View>
            <View style={{ padding: space.l, gap: 6 }}>
              <Row>
                <T kind="caption" color={colors.textSecondary} style={{ flex: 1 }}>{next ? `Next due: ${next.title} · ${next.due}` : 'Nothing due right now'}</T>
                <Icon name="chevron" size={18} />
              </Row>
              {fresh > 0 && <Tag tone="info" label={`${fresh} new today`} />}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

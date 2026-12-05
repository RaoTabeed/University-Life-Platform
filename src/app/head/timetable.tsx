import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, ChipRow, EmptyState, ErrorState, IconBox, Row, Screen, Skeleton, T, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useApp, useLoader } from '@/store/app';
import { DAY_NAMES, toMinutes } from '@/data/mock';
import { colors } from '@/theme';

const DAYS = [1, 2, 3, 4, 5];

// University Head: the weekly timetable (BCS-5E). Tap a class to change its day, time or room.
export default function HeadTimetable() {
  const { unread, timetable } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const [day, setDay] = useState('All');
  const shown = DAYS.filter((d) => day === 'All' || DAY_NAMES[d] === day);

  return (
    <Screen>
      <TopBar title="Timetable" unread={unread} />
      <T kind="caption" color={colors.textSecondary}>BCS-5E · Fall 2026 · {timetable.length} classes a week</T>
      <T kind="h1">Weekly timetable</T>
      <ChipRow options={['All', ...DAYS.map((d) => DAY_NAMES[d])]} value={day} onChange={setDay} />
      {loading ? <Skeleton lines={3} message="Loading the timetable…" /> : error ? <ErrorState onRetry={retry} /> : shown.map((d) => {
        const slots = timetable.filter((s) => s.day === d).sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
        return (
          <View key={d} style={{ gap: 8 }}>
            <T kind="title">{DAY_NAMES[d]}</T>
            {slots.length === 0 ? <EmptyState icon="calendar" title="No classes" body={`Nothing is scheduled on ${DAY_NAMES[d]}.`} /> : slots.map((s) => (
              <Card key={s.id} onPress={() => router.push(`/slot/${s.id}`)} accessibilityLabel={`${DAY_NAMES[d]} ${s.time}, ${s.title}, ${s.room}. Change`} style={{ padding: 12 }}>
                <Row>
                  <IconBox name="book" />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T kind="title">{s.title}</T>
                    <T kind="caption" color={colors.textSecondary}>{s.time} · {s.room}</T>
                  </View>
                  <Icon name="edit" size={18} color={colors.primary} />
                </Row>
              </Card>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}

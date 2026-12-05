import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, ChipRow, EmptyState, ErrorState, IconBox, Row, Screen, Skeleton, T, Tag, TopBar } from '@/components/ui';
import type { IconName } from '@/components/Icon';
import { useApp, useLoader } from '@/store/app';
import { addDays, dayLabel, parseDay, ROOM_CHANGES, TODAY } from '@/data/mock';
import { colors, font } from '@/theme';

type Entry = { key: string; kind: 'Classes' | 'Deadlines' | 'Events' | 'Study'; time: string; title: string; meta: string; href?: string; changed?: boolean; cancelled?: string; done?: boolean };
const KIND: Record<Entry['kind'], [IconName, string, string]> = {
  Classes: ['book', colors.primaryTint, colors.primary],
  Deadlines: ['clock', colors.errorTint, colors.error],
  Events: ['ticket', colors.successTint, colors.success],
  Study: ['sparkle', colors.secondaryTint, colors.secondary],
};
// "10:00 AM" → minutes, so each day is listed in time order.
const minutes = (t: string) => { const m = /(\d{1,2}):(\d{2}) (AM|PM)/.exec(t); return m ? ((+m[1] % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2] : 0; };

// Calendar — two weeks of classes, deadlines and registered events, grouped by day.
export default function Calendar() {
  const { unread, courses, events, registered, cancellations, submissions, user, studySessions, quizAttempts, timetable } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const [filter, setFilter] = useState('All');

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => addDays(TODAY, i)).map((d) => {
    const label = dayLabel(d);
    const same = (s: string) => parseDay(s)?.getTime() === d.getTime();
    const entries: Entry[] = [
      ...timetable.filter((c) => c.day === d.getDay()).map((c) => {
        const moved = ROOM_CHANGES.find((r) => r.date === label && r.title === c.title);
        // A cancelled class stays visible with its label instead of disappearing.
        const off = cancellations.find((x) => x.date === label && x.time === c.time && x.title === c.title);
        return { key: `${label}${c.time}`, kind: 'Classes' as const, time: c.time, title: c.title, meta: moved ? `${moved.room} · Room changed` : c.room, changed: !!moved && !off, cancelled: off?.reason };
      }),
      ...courses.flatMap((c) => c.items.filter((i) => i.due && same(i.due)).map((i) => ({
        key: i.id, kind: 'Deadlines' as const, time: i.due!.split(', ')[1] ?? '', title: i.title, meta: `${c.code} ${c.name}`,
        href: i.type === 'assignment' || i.type === 'quiz' ? `/${i.type}/${i.id}?course=${c.id}` : `/course/${c.id}`, done: !!submissions[`${user?.id}:${i.id}`] || !!quizAttempts[`${user?.id}:${i.id}`]?.submittedAt,
      }))),
      ...events.filter((e) => registered[e.id] && same(e.date)).map((e) => ({ key: e.id, kind: 'Events' as const, time: e.time, title: e.title, meta: e.venue, href: `/event/${e.id}` })),
      // Study sessions the student saved from Study with AI.
      ...studySessions.filter((s) => s.date === label).map((s) => ({
        key: s.id, kind: 'Study' as const, time: s.time, title: s.title, meta: `${s.minutes} min · ${courses.find((c) => c.id === s.courseId)?.code ?? 'Study'}`, href: `/study/${s.courseId}`,
      })),
    ].filter((x) => filter === 'All' || x.kind === filter).sort((a, b) => minutes(a.time) - minutes(b.time));
    return { label, isToday: d.getTime() === TODAY.getTime(), entries };
  }).filter((d) => d.entries.length > 0), [courses, events, registered, filter, cancellations, submissions, user, studySessions, quizAttempts, timetable]);

  return (
    <Screen>
      <TopBar title="Calendar" unread={unread} />
      <T kind="h1">Next two weeks</T>
      <ChipRow options={['All', 'Classes', 'Deadlines', 'Events', 'Study']} value={filter} onChange={setFilter} />
      {loading ? <Skeleton lines={3} message="Loading your calendar…" /> : error ? <ErrorState onRetry={retry} /> : days.length === 0 ? (
        <EmptyState icon="calendar" title={filter === 'Events' ? 'No events in your calendar' : filter === 'Study' ? 'No study sessions yet' : 'Nothing here'}
          body={filter === 'Events' ? 'Events you register for appear here.' : filter === 'Study' ? 'Open a course and use Study with AI → Study plan to add sessions.' : 'Try another filter.'}
          actionLabel={filter === 'Events' ? 'Browse events' : 'Show all'} onAction={() => (filter === 'Events' ? router.push('/events') : setFilter('All'))} />
      ) : days.map((d) => (
        <View key={d.label} style={{ gap: 8, marginTop: 4 }}>
          <Row gap={8}>
            <T kind="title" style={{ fontFamily: font.bold }}>{d.label}</T>
            {d.isToday && <Tag tone="info" label="Today" />}
          </Row>
          {d.entries.map((x) => {
            const [icon, bg, fg] = KIND[x.kind];
            return (
              <Card key={x.key} onPress={x.href ? () => router.push(x.href as never) : undefined} accessibilityLabel={`${x.time}, ${x.title}, ${x.cancelled ? `cancelled. ${x.cancelled}` : x.meta}`} style={{ padding: 12 }}>
                <Row>
                  <IconBox name={icon} bg={x.cancelled ? colors.disabledBg : bg} fg={x.cancelled ? colors.textSecondary : fg} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T kind="title" numberOfLines={2} color={x.cancelled ? colors.textSecondary : colors.text} style={x.cancelled ? { textDecorationLine: 'line-through' } : undefined}>{x.title}</T>
                    {x.cancelled
                      ? <><Row gap={6}><Tag tone="error" label="Cancelled" /><T kind="caption" color={colors.textSecondary}>{x.time} · {x.meta}</T></Row><T kind="caption" color={colors.textSecondary} numberOfLines={2}>{x.cancelled}</T></>
                      : x.changed
                      ? <Row gap={6}><Tag tone="warning" label="Room changed" /><T kind="caption" color={colors.textSecondary}>{x.time} · {x.meta.split(' · ')[0]}</T></Row>
                      : <T kind="caption" color={colors.textSecondary}>{x.time} · {x.meta}</T>}
                  </View>
                  <T kind="overline" color={x.done ? colors.success : fg}>{x.kind === 'Deadlines' ? (x.done ? 'DONE' : 'DUE') : x.kind === 'Events' ? 'EVENT' : x.kind === 'Study' ? 'STUDY' : 'CLASS'}</T>
                </Row>
              </Card>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Banner, Button, Card, ChipRow, EmptyState, ErrorState, IconBox, Row, Screen, Section, Skeleton, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ITEM_META } from '@/components/screens';
import { useApp, useLoader } from '@/store/app';
import { dayLabel, daysFromToday, TODAY, todayClasses, toMinutes } from '@/data/mock';
import { colors, space } from '@/theme';

const inDays = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

// Student Home: today's timeline, with room-changed and cancelled-class banners pinned on top.
export default function StudentHome() {
  const { user, unread, events, registered, courses, cancellations, submissions, quizAttempts, timetable } = useApp();
  // Turned in (assignment) or submitted (quiz): no longer a pending deadline.
  const turnedIn = (itemId: string) => !!submissions[`${user?.id}:${itemId}`] || !!quizAttempts[`${user?.id}:${itemId}`]?.submittedAt;
  const openDeadline = (d: { id: string; type: string; course: { id: string } }) =>
    router.push((d.type === 'assignment' || d.type === 'quiz' ? `/${d.type}/${d.id}?course=${d.course.id}` : `/course/${d.course.id}`) as never);
  const { loading, error, retry } = useLoader(() => true);
  const [filter, setFilter] = useState('Today');

  const deadlines = useMemo(() => courses
    .flatMap((c) => c.items.filter((i) => i.due).map((i) => ({ ...i, course: c, days: daysFromToday(i.due!) ?? 99 })))
    .filter((i) => i.days >= 0)
    .sort((a, b) => a.days - b.days), [courses]);
  const latest = useMemo(() => {
    const all = courses.flatMap((c) => c.items.filter((i) => i.type === 'announcement').map((i) => ({ ...i, course: c })));
    return all.find((i) => i.posted === 'Just now') ?? all[0];
  }, [courses]);
  const myEvents = events.filter((e) => registered[e.id]);
  const dueToday = deadlines.filter((d) => d.days === 0);
  // Cancelled classes are pinned on top (most urgent first) and marked in today's timeline; nothing disappears.
  const today = dayLabel(TODAY);
  const cancelledToday = (title: string) => cancellations.find((x) => x.date === today && x.title === title);
  const pinned = [...cancellations].sort((a, b) => (daysFromToday(a.date) ?? 0) - (daysFromToday(b.date) ?? 0) || toMinutes(a.time) - toMinutes(b.time));
  // Today's classes come from the live timetable, so a University Head's change shows here straight away.
  const classes = useMemo(() => todayClasses(timetable), [timetable]);
  // "Next" is the first class that hasn't started yet and isn't cancelled.
  const nextIdx = classes.findIndex((t) => t.status === 'later' && !cancelledToday(t.title));
  const roomChanged = classes.find((t) => t.changed && !cancelledToday(t.title));

  return (
    <Screen>
      <TopBar title="Home" unread={unread} />
      <T kind="caption" color={colors.textSecondary}>Friday, 4 December</T>
      <T kind="h1">Good morning, {user?.name.split(' ')[0]}</T>
      {loading ? <Skeleton lines={3} message="Loading your day…" /> : error ? <ErrorState onRetry={retry} /> : (
        <>
          {pinned.map((x) => (
            <Banner key={x.id} tone="error" title="Class cancelled" body={`${x.title} · ${x.date === today ? 'Today' : x.date}, ${x.time}. ${x.reason}`}
              action={<Button kind="text" label="See in Calendar" onPress={() => router.push('/student/calendar')} style={{ alignSelf: 'flex-start', marginLeft: -12, minHeight: 40 }} />} />
          ))}
          {roomChanged && <Banner title="Room changed" body={`${roomChanged.title} now in ${roomChanged.room} · ${roomChanged.time}`} />}
          <ChipRow options={['Today', 'This week', `Deadlines (${deadlines.length})`]} value={filter.startsWith('Deadlines') ? `Deadlines (${deadlines.length})` : filter}
            onChange={(v) => setFilter(v.startsWith('Deadlines') ? 'Deadlines' : v)} />
          {filter === 'This week' ? (
            <Card><T kind="caption" color={colors.textSecondary}>Your full week — classes, deadlines and events — is in Calendar.</T><Button kind="text" label="Open Calendar" onPress={() => router.push('/student/calendar')} style={{ alignSelf: 'flex-start', marginLeft: -12 }} /></Card>
          ) : filter === 'Deadlines' ? (
            deadlines.length === 0 ? <EmptyState icon="checkCircle" title="No upcoming deadlines" body="New assignments and quizzes from your teachers appear here." /> : deadlines.map((d) => {
              const m = ITEM_META[d.type];
              return (
                <Card key={d.id} onPress={() => openDeadline(d)} accessibilityLabel={`${d.title}, ${turnedIn(d.id) ? 'turned in' : `due ${d.due}`}`}>
                  <Row style={{ alignItems: 'flex-start' }}>
                    <IconBox name={m.icon} bg={m.bg} fg={m.fg} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <T kind="title">{d.title}</T>
                      <T kind="caption" color={colors.textSecondary}>{d.course.code} {d.course.name}</T>
                      <Row gap={6} style={{ flexWrap: 'wrap' }}>
                        {turnedIn(d.id) ? <Tag tone="success" label={d.type === 'quiz' ? 'Done' : 'Turned in'} /> : d.days <= 2 ? <Tag tone="error" label={`Due ${inDays(d.days)}`} /> : <Tag tone="neutral" label={`Due ${inDays(d.days)}`} />}
                        <T kind="caption" color={colors.textSecondary}>{d.due}</T>
                      </Row>
                    </View>
                  </Row>
                </Card>
              );
            })
          ) : (
            <>
              {classes.length === 0 && (
                <Card><Row><IconBox name="calendar" /><View style={{ flex: 1 }}><T kind="title">No classes today</T><T kind="caption" color={colors.textSecondary}>Your week is in Calendar.</T></View></Row></Card>
              )}
              {classes.map((t, i) => {
                const off = cancelledToday(t.title);
                const next = i === nextIdx;
                const done = t.status === 'done';
                return (
                  <View key={t.id} style={{ flexDirection: 'row', gap: 10 }} accessible accessibilityLabel={`${t.time}, ${t.title}, ${off ? `cancelled. ${off.reason}` : `${t.changed ? 'room changed, ' : ''}${t.meta}`}`}>
                    <T kind="overline" color={colors.textSecondary} style={{ width: 52, textAlign: 'right', marginTop: 14 }}>{t.time.replace(/ ?(AM|PM)$/, '')}</T>
                    <Card style={[{ flex: 1, padding: 12, gap: 4 }, next && { borderWidth: 2, borderColor: colors.primary }, (done || off) && { opacity: 0.7 }]}>
                      <Row gap={8}>
                        <T kind="title" style={[{ flex: 1 }, off && { textDecorationLine: 'line-through' }]}>{t.title}</T>
                        {next && <Tag tone="info" label="Next" />}
                        {t.status === 'now' && !off && <Tag tone="neutral" label="In progress" />}
                      </Row>
                      {off ? <Row gap={6}><Tag tone="error" label="Cancelled" /><T kind="caption" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={2}>{off.reason}</T></Row>
                        : t.changed ? <Row gap={6}><Tag tone="warning" label="Room changed" /><T kind="caption" color={colors.textSecondary} style={{ flex: 1 }}>{t.meta}</T></Row>
                        : <T kind="caption" color={colors.textSecondary}>{t.meta}</T>}
                    </Card>
                  </View>
                );
              })}
              {deadlines.filter((d) => !turnedIn(d.id)).slice(0, 1).map((d) => (
                <View key={d.id} style={{ flexDirection: 'row', gap: 10 }} accessible accessibilityLabel={`Next deadline: ${d.title}, ${d.due}`}>
                  <T kind="overline" color={colors.textSecondary} style={{ width: 52, textAlign: 'right', marginTop: 14 }}>{dueToday.length ? d.due!.split(', ')[1] : 'NEXT'}</T>
                  <Card onPress={() => openDeadline(d)} accessibilityLabel={d.title} style={{ flex: 1, padding: 12, gap: 4 }}>
                    <Row gap={8}><T kind="title" style={{ flex: 1 }}>{d.title}</T><Tag tone="error" label="Due" /></Row>
                    <T kind="caption" color={colors.textSecondary}>{d.course.name} · {d.due} · {inDays(d.days)}</T>
                  </Card>
                </View>
              ))}
            </>
          )}
          <Section title="My events" action={<Button kind="text" label="See all" onPress={() => router.push('/events')} />}>
            {myEvents.length === 0 ? (
              <Card onPress={() => router.push('/events')} accessibilityLabel="Find an event">
                <Row><IconBox name="ticket" /><View style={{ flex: 1 }}><T kind="title">No events yet</T><T kind="caption" color={colors.textSecondary}>Browse upcoming society events</T></View><Icon name="chevron" size={18} /></Row>
              </Card>
            ) : myEvents.map((e) => (
              <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityLabel={e.title}>
                <Row><IconBox name="ticket" bg={colors.successTint} fg={colors.success} /><View style={{ flex: 1, gap: 2 }}><T kind="title">{e.title}</T><T kind="caption" color={colors.textSecondary}>{e.date} · {e.time} · {e.venue}</T></View><Tag tone="success" label="Registered" /></Row>
              </Card>
            ))}
          </Section>
          {latest && (
            <Section title="Latest announcement">
              <Card onPress={() => router.push(`/course/${latest.course.id}`)} accessibilityLabel={latest.title}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <IconBox name="megaphone" bg={colors.secondaryTint} fg={colors.secondary} />
                  <View style={{ flex: 1, gap: 2 }}><T kind="title">{latest.title}</T><T kind="caption" color={colors.textSecondary} numberOfLines={2}>{latest.details}</T><T kind="caption" color={colors.textSecondary}>{latest.course.code} · {latest.posted}</T></View>
                  <Icon name="chevron" size={18} />
                </Row>
              </Card>
            </Section>
          )}
          <View style={{ height: space.s }} />
        </>
      )}
    </Screen>
  );
}

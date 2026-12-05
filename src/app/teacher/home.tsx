import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { BottomSheet, Button, Card, EmptyState, ErrorState, IconBox, Row, Screen, Skeleton, T, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useApp, useLoader } from '@/store/app';
import { colors, space } from '@/theme';

// Teacher Home: courses + one "Create" entry point, like Google Classroom.
export default function TeacherHome() {
  const { user, unread, courses } = useApp();
  const { loading, error, retry } = useLoader(() => true);
  const [sheet, setSheet] = useState(false);
  const toReview = courses.reduce((n, c) => n + c.items.filter((i) => i.type === 'assignment').length, 0) * 9;
  return (
    <Screen>
      <TopBar title="Classes" unread={unread} />
      <T kind="caption" color={colors.textSecondary}>{user?.title}</T>
      <T kind="h1">Good morning, {user?.name.split(' ').slice(0, 2).join(' ')}</T>
      <Row gap={10}>
        <Card style={{ flex: 1, padding: 12, gap: 2 }}><T kind="h1" color={colors.primary}>{courses.length}</T><T kind="caption" color={colors.textSecondary}>Courses</T></Card>
        <Card style={{ flex: 1, padding: 12, gap: 2 }}><T kind="h1" color={colors.warningText}>{toReview}</T><T kind="caption" color={colors.textSecondary}>Submissions to review</T></Card>
      </Row>
      <Button label="Create" icon="plus" onPress={() => setSheet(true)} full accessibilityHint="Choose what to create" />
      <T kind="title" style={{ marginTop: space.s }}>My courses</T>
      {loading ? <Skeleton lines={2} message="Loading your courses…" /> : error ? <ErrorState onRetry={retry} /> : courses.length === 0 ? (
        <EmptyState icon="book" title="No courses yet" body="Create your first course to start posting work." actionLabel="Create course" onAction={() => router.push('/new-course')} />
      ) : courses.map((c) => (
        <Card key={c.id} onPress={() => router.push(`/course/${c.id}`)} accessibilityLabel={`${c.code} ${c.name}`} style={{ padding: 0, overflow: 'hidden' }}>
          <View style={{ backgroundColor: c.colour, padding: space.l, gap: 2 }}>
            <T kind="h2" color="#fff">{c.code} {c.name}</T>
            <T kind="caption" color="#E8EEF8">{c.section} · {c.room}</T>
          </View>
          <Row style={{ padding: space.l }}>
            <T kind="caption" color={colors.textSecondary} style={{ flex: 1 }}>{c.students} students · {c.items.length} posts</T>
            <Icon name="chevron" size={18} />
          </Row>
        </Card>
      ))}
      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Create">
        <View style={{ gap: 8 }}>
          <Card onPress={() => { setSheet(false); router.push('/new-course'); }} accessibilityLabel="New course">
            <Row><IconBox name="book" /><View style={{ flex: 1 }}><T kind="title">New course</T><T kind="caption" color={colors.textSecondary}>Code, name, section and room</T></View></Row>
          </Card>
          <Card onPress={() => { setSheet(false); router.push('/cancel-class'); }} accessibilityLabel="Cancel a class">
            <Row><IconBox name="calendar" bg={colors.errorTint} fg={colors.error} /><View style={{ flex: 1 }}><T kind="title">Cancel a class</T><T kind="caption" color={colors.textSecondary}>Students get one alert and see it on their calendar</T></View></Row>
          </Card>
          <T kind="caption" color={colors.textSecondary} style={{ marginTop: 4 }}>To post an assignment, quiz, notes or announcement, open a course and tap Create.</T>
          {courses.slice(0, 2).map((c) => (
            <Button key={c.id} kind="text" label={`Post in ${c.code} ${c.name}`} onPress={() => { setSheet(false); router.push(`/course/${c.id}?create=1`); }} style={{ justifyContent: 'flex-start' }} />
          ))}
        </View>
      </BottomSheet>
    </Screen>
  );
}

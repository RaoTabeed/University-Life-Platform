import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { BottomSheet, Button, Card, ChipRow, EmptyState, IconBox, Row, Screen, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ITEM_META } from '@/components/screens';
import { ClassItem, isPastDue } from '@/data/mock';
import { SOURCES } from '@/data/study';
import { useApp } from '@/store/app';
import { colors, space } from '@/theme';

// Teacher course page — Stream (all posts) and Classwork (by type), with a Create sheet like Google Classroom.
export default function CoursePage() {
  const { id, create } = useLocalSearchParams<{ id: string; create?: string }>();
  const { courses, user, submissions, quizAttempts } = useApp();
  const isTeacher = user?.role === 'teacher';
  const c = courses.find((x) => x.id === id);
  const [tab, setTab] = useState('Stream');
  // Opened from Teacher Home's Create button (?create=1): start with the Create sheet open.
  const [sheet, setSheet] = useState(() => !!create && isTeacher);
  const [reading, setReading] = useState<ClassItem | null>(null);
  if (!c) return <Screen><TopBar title="Course" back actions={false} /><EmptyState title="Course not found" body="It may have been archived." /></Screen>;
  const filters: Record<string, string | null> = { Stream: null, Assignments: 'assignment', Quizzes: 'quiz', Notes: 'material' };
  const list = c.items.filter((i) => !filters[tab] || i.type === filters[tab]);
  return (
    <Screen footer={isTeacher ? (
      <StickyBar>
        <Button kind="secondary" label="Cancel a class" onPress={() => router.push(`/cancel-class?course=${c.id}`)} style={{ flex: 1 }} accessibilityHint="Choose a class to cancel and tell students why" />
        <Button label="Create" icon="plus" onPress={() => setSheet(true)} style={{ flex: 1 }} />
      </StickyBar>
    ) : (
      <StickyBar>
        <Button label="Study with AI" icon="sparkle" onPress={() => router.push(`/study/${c.id}`)} style={{ flex: 1 }} accessibilityHint="Ask questions, summarize, practise or plan study time using this course's materials" />
      </StickyBar>
    )}>
      <TopBar title={c.code} back actions={false} />
      <View style={{ backgroundColor: c.colour, borderRadius: 12, padding: space.l, gap: 2 }}>
        <T kind="h2" color="#fff">{c.name}</T>
        <T kind="caption" color="#E8EEF8">{c.code} · {c.section} · {c.room} · {c.students} students</T>
      </View>
      <ChipRow options={['Stream', 'Assignments', 'Quizzes', 'Notes']} value={tab} onChange={setTab} />
      {list.length === 0 ? (
        <EmptyState icon="inbox" title={tab === 'Stream' ? 'Nothing posted yet' : `No ${tab.toLowerCase()} yet`} body={isTeacher ? 'Tap Create to post work or an announcement to this class.' : 'Your teacher hasn’t posted anything here yet.'} actionLabel={isTeacher ? 'Create' : undefined} onAction={() => setSheet(true)} />
      ) : list.map((i) => {
        const m = ITEM_META[i.type];
        // Students open an assignment or a quiz; anyone can open notes to read them.
        const key = `${user?.id}:${i.id}`;
        const work = !isTeacher && (i.type === 'assignment' || i.type === 'quiz');
        const attempt = i.type === 'quiz' ? quizAttempts[key] : undefined;
        const done = work && (i.type === 'assignment' ? !!submissions[key] : !!attempt?.submittedAt);
        const started = !!attempt && !attempt.submittedAt;
        const missing = work && !done && !started && !!i.due && isPastDue(i.due);
        const open = work ? () => router.push(`/${i.type}/${i.id}?course=${c.id}` as never) : i.type === 'material' ? () => setReading(i) : undefined;
        const state = done ? (i.type === 'quiz' ? `Done, ${attempt?.score} of ${attempt?.total}` : 'Turned in') : started ? 'In progress' : missing ? 'Missing, closed' : `Due ${i.due}`;
        return (
          <Card key={i.id} onPress={open}
            accessibilityLabel={work ? `${i.title}. ${state}. Opens the ${i.type}` : i.type === 'material' ? `${i.title}. Opens the notes` : undefined}>
            <Row style={{ alignItems: 'flex-start' }}>
              <IconBox name={m.icon} bg={m.bg} fg={m.fg} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row gap={8} style={{ flexWrap: 'wrap' }}>
                  <T kind="overline" color={m.fg}>{m.label.toUpperCase()}</T>
                  {done && <Tag tone="success" label={i.type === 'quiz' ? `Done · ${attempt?.score}/${attempt?.total}` : 'Turned in'} />}
                  {started && <Tag tone="warning" label="In progress" />}
                  {missing && <Tag tone="error" label="Missing" />}
                </Row>
                <T kind="title">{i.title}</T>
                <T kind="caption" color={colors.textSecondary}>{i.details}</T>
                {i.due && <T kind="caption" color={colors.text}>Due {i.due}{i.points ? ` · ${i.points} points` : ''}{i.duration ? ` · ${i.duration} min` : ''}{i.questions ? ` · ${i.questions} questions` : ''}</T>}
                {i.link && <T kind="caption" color={colors.primary}>📎 {i.link}</T>}
                <T kind="caption" color={colors.textSecondary}>Posted {i.posted}</T>
              </View>
              {open && <Icon name="chevron" size={18} />}
            </Row>
          </Card>
        );
      })}
      {/* Notes reader: what the material covers, with a way into Study with AI for students. */}
      <BottomSheet visible={!!reading} onClose={() => setReading(null)} title={reading?.title ?? 'Notes'}>
        {reading && (() => {
          const src = SOURCES.find((x) => x.itemId === reading.id);
          return (
            <View style={{ gap: space.s }}>
              {!!reading.link && <Row gap={8}><Icon name="doc" size={18} color={colors.primary} /><T kind="body" color={colors.primary} style={{ flex: 1 }}>{reading.link}</T></Row>}
              <T kind="caption" color={colors.textSecondary}>Posted {reading.posted}{src ? ` · ${src.ref}` : ''}</T>
              <ScrollView style={{ maxHeight: 260 }}><T kind="body">{src?.text ?? reading.details}</T></ScrollView>
              {!isTeacher && src && <Button label="Study this with AI" icon="sparkle" full onPress={() => { setReading(null); router.push(`/study/${c.id}`); }} />}
              <Button kind="secondary" label="Close" full onPress={() => setReading(null)} />
            </View>
          );
        })()}
      </BottomSheet>
      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={`Create in ${c.code}`}>
        <View style={{ gap: 8 }}>
          {(['assignment', 'quiz', 'material', 'announcement'] as const).map((t) => {
            const m = ITEM_META[t];
            return (
              <Card key={t} onPress={() => { setSheet(false); router.push(`/create/${t}?course=${c.id}`); }} accessibilityLabel={m.label} style={{ padding: 12 }}>
                <Row><IconBox name={m.icon} bg={m.bg} fg={m.fg} /><T kind="title" style={{ flex: 1 }}>{m.label}</T></Row>
              </Card>
            );
          })}
        </View>
      </BottomSheet>
    </Screen>
  );
}

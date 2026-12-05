import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, Chip, EmptyState, Field, IconBox, Row, Screen, Section, T, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ITEM_META } from '@/components/screens';
import { useApp } from '@/store/app';
import { SOCIETIES } from '@/data/mock';
import { colors } from '@/theme';

type Hit = { key: string; title: string; meta: string; href: string; icon: 'ticket' | 'groups' | 'book' | 'assignment' | 'quiz' | 'material' | 'megaphone' };

// Global search — results depend on the role, so nobody finds a screen they can’t open.
export default function Search() {
  const { user, events, courses } = useApp();
  const [q, setQ] = useState('');
  const role = user?.role;

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const has = (...s: (string | undefined)[]) => s.some((x) => x?.toLowerCase().includes(term));
    const visibleEvents = events.filter((e) =>
      e.status === 'approved' || (role === 'organiser' && e.society === user?.society) || (role === 'head' && e.status !== 'draft'));
    const out: { title: string; hits: Hit[] }[] = [
      { title: 'Events', hits: visibleEvents.filter((e) => has(e.title, e.society, e.venue, e.about)).map((e) => ({
        key: e.id, title: e.title, meta: `${e.society} · ${e.date}`, icon: 'ticket',
        href: role === 'head' && e.status === 'pending' ? `/review/${e.id}` : `/event/${e.id}`,
      })) },
      { title: 'Societies', hits: SOCIETIES.filter((s) => has(s.name, s.meta)).map((s) => ({ key: s.id, title: s.name, meta: s.meta, icon: 'groups', href: `/society/${s.id}` })) },
    ];
    if (role === 'student' || role === 'teacher') {
      out.push({ title: 'Courses', hits: courses.filter((c) => has(c.code, c.name)).map((c) => ({ key: c.id, title: `${c.code} ${c.name}`, meta: `${c.section} · ${c.room}`, icon: 'book', href: `/course/${c.id}` })) });
      out.push({ title: 'Classwork', hits: courses.flatMap((c) => c.items.filter((i) => has(i.title, i.details)).map((i) => ({
        key: i.id, title: i.title, meta: `${c.code} · ${ITEM_META[i.type].label}${i.due ? ` · due ${i.due}` : ''}`, icon: ITEM_META[i.type].icon as Hit['icon'],
        // Students go straight to the assignment so they can turn work in.
        href: role === 'student' && (i.type === 'assignment' || i.type === 'quiz') ? `/${i.type}/${i.id}?course=${c.id}` : `/course/${c.id}`,
      }))) });
    }
    return out.filter((g) => g.hits.length > 0);
  }, [q, events, courses, role, user?.society]);

  const ideas = role === 'teacher' ? ['Quiz', 'Assignment', 'HCI'] : role === 'head' ? ['Futsal', 'Debate', 'Auditorium'] : ['Workshop', 'Coding', 'Music'];

  return (
    <Screen>
      <TopBar title="Search" back actions={false} />
      <Field label="Search" value={q} onChangeText={setQ} placeholder="Events, societies, courses…" autoFocus autoCapitalize="none" returnKeyType="search" />
      {q.trim().length < 2 ? (
        <View style={{ gap: 8 }}>
          <T kind="caption" color={colors.textSecondary}>Type at least 2 letters. Try:</T>
          <Row gap={8}>{ideas.map((i) => <Chip key={i} label={i} onPress={() => setQ(i)} />)}</Row>
        </View>
      ) : groups.length === 0 ? (
        <EmptyState icon="search" title={`No results for “${q.trim()}”`} body="Check the spelling or try a shorter word." actionLabel="Clear search" onAction={() => setQ('')} />
      ) : groups.map((g) => (
        <Section key={g.title} title={`${g.title} (${g.hits.length})`}>
          {g.hits.map((h) => (
            <Card key={h.key} onPress={() => router.push(h.href as never)} accessibilityLabel={`${h.title}, ${h.meta}`} style={{ padding: 12 }}>
              <Row><IconBox name={h.icon} /><View style={{ flex: 1, gap: 2 }}><T kind="title" numberOfLines={1}>{h.title}</T><T kind="caption" color={colors.textSecondary} numberOfLines={1}>{h.meta}</T></View><Icon name="chevron" size={18} /></Row>
            </Card>
          ))}
        </Section>
      ))}
    </Screen>
  );
}

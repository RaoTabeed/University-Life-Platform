import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Field, Row, Screen, Section, T, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { useApp } from '@/store/app';
import { Role } from '@/data/mock';
import { colors, space, TOUCH } from '@/theme';

type QA = { q: string; a: string; roles: (Role | 'all')[] };
const FAQ: QA[] = [
  { roles: ['student'], q: 'How do I register for an event?', a: 'Open Societies → See upcoming events, pick an event and tap Register. We check your timetable first and show any clash before you confirm. Your ticket appears on the event page.' },
  { roles: ['student'], q: 'Why does a class say “Cancelled”?', a: 'Your teacher cancelled that session. It stays on Home and Calendar with the reason, so you know it was not a mistake. You get one alert about it.' },
  { roles: ['student'], q: 'Can I change a file after turning it in?', a: 'Yes, until the due time. Open the assignment, tap Unsubmit, then turn in the new file.' },
  { roles: ['student'], q: 'Are Study with AI answers checked?', a: 'In this prototype every answer is a labelled sample written from your course materials. Each one links to its source so you can check it. If the materials do not cover a question, it says “Uncertain” instead of guessing.' },
  { roles: ['student'], q: 'How do I apply to a society?', a: 'Open the society and look under Recruitment. Open a role and tap Review and send. You can see the status there and withdraw while it is pending.' },
  { roles: ['organiser'], q: 'Why can’t I see which students have a clash?', a: 'To protect privacy you only see totals for each candidate time. Totals are hidden for audiences under ten students.' },
  { roles: ['organiser'], q: 'My event was not approved. What now?', a: 'Open it from My society → Not approved. The reason from Student Affairs is shown at the top. Edit and send it again.' },
  { roles: ['teacher'], q: 'I cancelled the wrong class.', a: 'Tap Undo on the message that appears straight after. It removes the alert and the announcement for students.' },
  { roles: ['head'], q: 'Can I undo an approval?', a: 'No — the society and students are told straight away, which is why Approve asks you to confirm first.' },
  { roles: ['all'], q: 'How do I stop so many alerts?', a: 'Profile → Notification preferences. Turn off categories, choose a daily or weekly summary, and set quiet hours. Urgent class changes still reach you once.' },
  { roles: ['all'], q: 'I forgot my password.', a: 'On Sign in, tap Forgot password? and enter your university email. We send a reset link.' },
];

// Help: role-specific questions, the first-time guide again, and contacts.
export default function Help() {
  const { user } = useApp();
  const toast = useToast();
  const [open, setOpen] = useState<number | null>(null);
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const list = FAQ.filter((f) => (f.roles.includes('all') || (user && f.roles.includes(user.role))) && (!term || `${f.q} ${f.a}`.toLowerCase().includes(term)));
  const mail = (to: string) => Linking.openURL(`mailto:${to}`).catch(() => toast({ text: `Email ${to}`, tone: 'info' }));

  return (
    <Screen>
      <TopBar title="Help" back actions={false} />
      <Field label="Search help" value={q} onChangeText={setQ} placeholder="e.g. password, clash, unsubmit" autoCapitalize="none" />
      <Section title="Common questions">
        {list.length === 0 ? (
          <Card><T kind="body">No answers match “{q.trim()}”.</T><T kind="caption" color={colors.textSecondary}>Try another word, or contact Student Affairs below.</T></Card>
        ) : list.map((f, i) => {
          const isOpen = open === i;
          return (
            <Card key={f.q} style={{ padding: 0 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={f.q} accessibilityState={{ expanded: isOpen }} aria-expanded={isOpen} onPress={() => setOpen(isOpen ? null : i)}
                style={({ pressed }) => [{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 10, padding: space.m }, pressed && { backgroundColor: '#EEF2F8' }]}>
                <T kind="title" style={{ flex: 1 }}>{f.q}</T>
                <View style={{ transform: [{ rotate: isOpen ? '-90deg' : '90deg' }] }}><Icon name="chevron" size={18} color={colors.textSecondary} /></View>
              </Pressable>
              {isOpen && <T kind="body" color={colors.textSecondary} style={{ paddingHorizontal: space.m, paddingBottom: space.m }}>{f.a}</T>}
            </Card>
          );
        })}
      </Section>
      <Button kind="secondary" label="Show the first-time guide again" icon="info" onPress={() => router.push('/guide')} full />
      <Section title="Still stuck?">
        <Card style={{ gap: space.s }}>
          <Row gap={10}><Icon name="person" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>Student Affairs · Room 104, Admin Block · Mon–Fri, 9 AM – 4 PM</T></Row>
          <Button kind="text" label="Email studentaffairs@nu.edu.pk" icon="megaphone" onPress={() => mail('studentaffairs@nu.edu.pk')} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
          <Button kind="text" label="Report a problem with the app" icon="warning" onPress={() => mail('ulp-support@nu.edu.pk')} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
        </Card>
      </Section>
    </Screen>
  );
}

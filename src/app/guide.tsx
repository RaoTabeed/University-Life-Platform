import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Row, T } from '@/components/ui';
import { Icon, type IconName } from '@/components/Icon';
import { useApp } from '@/store/app';
import { ROLE_HOME, Role } from '@/data/mock';
import { colors, space } from '@/theme';

type Step = { icon: IconName; title: string; body: string };
const DATA_STEP: Step = {
  icon: 'shield', title: 'How we use your data',
  body: 'We use your timetable, courses and registrations only to build your calendar, check clashes and send the alerts you choose. Society event admins only see how many students have a clash — never your timetable or name. You can change alerts any time in Profile → Notification preferences.',
};
const STEPS: Record<Role, Step[]> = {
  student: [
    { icon: 'home', title: 'Your day on Home', body: 'Classes in time order with the next one highlighted. Room changes and cancelled classes are pinned on top so you never miss them.' },
    { icon: 'ticket', title: 'Events without clashes', body: 'Before you register for an event we check it against your timetable and warn you about any clash.' },
    { icon: 'assignment', title: 'Coursework in one place', body: 'Turn in assignments, take quizzes and use Study with AI inside each course. AI answers are labelled samples with sources you can check.' },
    DATA_STEP,
  ],
  organiser: [
    { icon: 'plus', title: 'Create an event in 3 steps', body: 'Details, choose a time, review. Your answers are kept if you go back.' },
    { icon: 'stats', title: 'Pick the time with fewest clashes', body: 'For each candidate time you see how many students in your audience have a class — totals only.' },
    { icon: 'users', title: 'Recruit members', body: 'Review applications from students and accept or decline them. They are told straight away.' },
    DATA_STEP,
  ],
  head: [
    { icon: 'checkCircle', title: 'Approve events', body: 'Pending requests are listed oldest first. Approve, or reject with a reason the society can act on.' },
    { icon: 'calendar', title: 'Keep the timetable right', body: 'Change a class room or time slot. We stop you if the room is already taken.' },
    DATA_STEP,
  ],
  teacher: [
    { icon: 'plus', title: 'Post to your class', body: 'Create assignments, quizzes, notes and announcements. Students get one alert.' },
    { icon: 'close', title: 'Cancel a class', body: 'Pick the class, give a reason, and every student is told — with Undo if you tapped by mistake.' },
    DATA_STEP,
  ],
};

// First visit: a short guide and the data notice, shown once per account.
// Skip is always available; the last step needs an explicit "I understand". Shown once per account; Help can show it again.
export default function Guide() {
  const { user, markGuideSeen } = useApp();
  const [i, setI] = useState(0);
  if (!user) return null;
  const steps = STEPS[user.role];
  const step = steps[i];
  const last = i === steps.length - 1;
  const finish = () => { markGuideSeen(); router.replace(ROLE_HOME[user.role] as never); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: space.l, paddingTop: space.s }}>
        <View accessibilityLiveRegion="polite"><T kind="caption" color={colors.textSecondary}>Step {i + 1} of {steps.length}</T></View>
        {!last ? <Button kind="text" label="Skip" onPress={() => setI(steps.length - 1)} accessibilityHint="Goes to the last step about your data" /> : <View style={{ height: 48 }} />}
      </Row>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: space.xl, gap: space.l, justifyContent: 'center' }}>
        <View style={{ width: 88, height: 88, borderRadius: 24, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
          <Icon name={step.icon} size={44} color={colors.primary} />
        </View>
        <T kind="h1" center>{step.title}</T>
        <T kind="body" center color={colors.textSecondary}>{step.body}</T>
        {/* Progress dots: the current step is wider, not only darker. */}
        <Row gap={8} style={{ justifyContent: 'center' }}>
          {steps.map((_, k) => <View key={k} style={{ width: k === i ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? colors.primary : colors.border }} />)}
        </Row>
      </ScrollView>
      <View style={{ padding: space.l, gap: space.s }}>
        {last ? <Button label="I understand — let’s start" icon="check" onPress={finish} full /> : <Button label="Next" onPress={() => setI(i + 1)} full />}
        {i > 0 && <Button kind="text" label="Back" onPress={() => setI(i - 1)} />}
      </View>
    </SafeAreaView>
  );
}

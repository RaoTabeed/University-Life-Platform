import { View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, T } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { colors, space } from '@/theme';

// Welcome: first screen; one primary action (Sign in) and one secondary (Create account).
export default function Welcome() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, padding: space.xl, justifyContent: 'space-between' }}>
      <View style={{ marginTop: 72, gap: space.m }}>
        <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="book" size={36} color="#fff" />
        </View>
        <T kind="h1" style={{ fontSize: 28, lineHeight: 36, marginTop: space.l }}>University Life Platform</T>
        <T kind="body" color={colors.textSecondary}>Classes, deadlines, announcements and society events — in one place.</T>
        <View style={{ gap: 10, marginTop: space.l }}>
          {[['calendar', 'See your day in time order'], ['warning', 'Get warned about clashes before you register'], ['bell', 'Choose which alerts you get']].map(([i, t]) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Icon name={i as never} size={20} color={colors.primary} /><T kind="body">{t}</T>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: space.m, marginBottom: space.l }}>
        <Button label="Sign in" onPress={() => router.push('/sign-in')} full />
        <Button kind="secondary" label="Create a student account" onPress={() => router.push('/sign-up')} full />
        <T kind="caption" color={colors.textSecondary} center>Teachers, event admins and university staff use the account given by the university.</T>
      </View>
    </SafeAreaView>
  );
}

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '@/store/app';
import { ToastProvider } from '@/components/Toast';
import { colors } from '@/theme';

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  if (!loaded) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} /></View>;
  return (
    <SafeAreaProvider>
      <AppProvider>
        <ToastProvider>
          <StatusBar style="dark" />
          <RootStack />
        </ToastProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

// Every route is guarded: signed-out users only see the auth screens, and each workspace only opens for its role.
function RootStack() {
  const { user } = useApp();
  const role = user?.role;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!user} redirectTo="/">
        <Stack.Screen name="welcome" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
      <Stack.Protected guard={!!user} redirectTo="/welcome">
        <Stack.Screen name="notifications" />
        <Stack.Screen name="guide" options={{ gestureEnabled: false }} />
        <Stack.Screen name="help" />
        <Stack.Screen name="notification-settings" />
        <Stack.Screen name="search" />
        <Stack.Screen name="events" />
        <Stack.Screen name="event/[id]" />
        <Stack.Screen name="society/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'student'} redirectTo="/">
        <Stack.Screen name="student" />
        <Stack.Screen name="assignment/[id]" />
        <Stack.Screen name="study/[id]" />
        <Stack.Screen name="apply/[id]" />
        <Stack.Screen name="quiz/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'organiser'} redirectTo="/">
        <Stack.Screen name="organiser" />
        <Stack.Screen name="new-event" />
        <Stack.Screen name="applications" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'head'} redirectTo="/">
        <Stack.Screen name="head" />
        <Stack.Screen name="review/[id]" />
        <Stack.Screen name="slot/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'teacher'} redirectTo="/">
        <Stack.Screen name="teacher" />
        <Stack.Screen name="new-course" />
        <Stack.Screen name="create/[type]" />
        <Stack.Screen name="cancel-class" />
      </Stack.Protected>
      <Stack.Protected guard={role === 'teacher' || role === 'student'} redirectTo="/">
        <Stack.Screen name="course/[id]" />
      </Stack.Protected>
    </Stack>
  );
}

import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Field, T, TopBar } from '@/components/ui';
import { useApp } from '@/store/app';
import { ROLE_HOME, ROLE_LABEL, USERS } from '@/data/mock';
import { colors, font, space } from '@/theme';

const EMAIL = /^[^\s@]+@([a-z]+\.)?nu\.edu\.pk$/i;

// Sign in: one form for all four roles; the account decides which Home opens.
export default function SignIn() {
  const { signIn, sessionNotice, clearSessionNotice, guideSeen } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Enter your university email.';
    else if (!EMAIL.test(email.trim())) e.email = 'Use your university email, e.g. name@nu.edu.pk.';
    if (!password) e.password = 'Enter your password.';
    setErrors(e); return Object.keys(e).length === 0;
  };
  const submit = async () => {
    setFormError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const u = await signIn(email, password);
      clearSessionNotice();
      // First visit: show the short guide and data notice once.
      router.replace((guideSeen[u.id] ? ROLE_HOME[u.role] : '/guide') as never);
    }
    catch (err) { setFormError((err as Error).message === 'offline' ? 'No internet connection. Check your connection and try again.' : (err as Error).message); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title="Sign in" back actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
          <T kind="body" color={colors.textSecondary}>Use the same email and password as your university portal.</T>
          {sessionNotice && !formError && <Banner tone="info" title="Your session expired" body="For your security you were signed out. Sign in again — nothing you saved was lost." />}
          {!!formError && <Banner tone="error" title="Couldn’t sign in" body={formError} />}
          <Field label="University email" value={email} onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: undefined })); }}
            onBlur={() => email && !EMAIL.test(email.trim()) && setErrors((e) => ({ ...e, email: 'Use your university email, e.g. name@nu.edu.pk.' }))}
            placeholder="name@nu.edu.pk" autoCapitalize="none" keyboardType="email-address" autoComplete="email" error={errors.email} />
          <View style={{ gap: 4 }}>
            <Field label="Password" value={password} onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
              placeholder="Your password" secure autoComplete="password" error={errors.password} onSubmitEditing={submit} />
            <Button kind="text" label="Forgot password?" onPress={() => router.push('/forgot-password')} style={{ alignSelf: 'flex-end' }} />
          </View>
          <Button label="Sign in" onPress={submit} loading={loading} full />
          <Button kind="text" label="New student? Create an account" onPress={() => router.replace('/sign-up')} />

          <View style={{ gap: 8, padding: space.l, borderRadius: 12, backgroundColor: colors.primaryTint }}>
            <T kind="overline" color={colors.primary}>DEMO ACCOUNTS — TAP TO FILL</T>
            {USERS.map((u) => (
              <Pressable key={u.id} accessibilityRole="button" onPress={() => { setEmail(u.email); setPassword(u.password); setErrors({}); setFormError(''); }}
                style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', borderRadius: 8, paddingHorizontal: 8, backgroundColor: pressed ? '#D6E0F2' : 'transparent' })}>
                <T kind="caption"><T kind="caption" style={{ fontFamily: font.semibold }}>{ROLE_LABEL[u.role]}</T>  ·  {u.email}  ·  {u.password}</T>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

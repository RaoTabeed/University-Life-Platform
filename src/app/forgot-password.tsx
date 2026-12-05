import { useState } from 'react';
import { ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Field, T, TopBar } from '@/components/ui';
import { isOffline, useApp } from '@/store/app';
import { colors, space } from '@/theme';

const EMAIL = /^[^\s@]+@([a-z]+\.)?nu\.edu\.pk$/i;

// Reset password — always shows the same confirmation, so the form can’t reveal which emails have accounts.
export default function ForgotPassword() {
  const { resetPassword } = useApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    setFormError('');
    if (!email.trim()) { setError('Enter your university email.'); return; }
    if (!EMAIL.test(email.trim())) { setError('Use your university email, e.g. name@nu.edu.pk.'); return; }
    setLoading(true);
    try { await resetPassword(email.trim()); setSent(true); }
    catch (err) { setFormError(isOffline(err) ? 'No internet connection. Check your connection and try again.' : (err as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="Reset password" back actions={false} />
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
        {sent ? (
          <>
            <Banner tone="success" title="Check your email" body={`If ${email.trim()} has an account, we sent it a reset link. The link works for 30 minutes.`} />
            <T kind="caption" color={colors.textSecondary}>No email after a few minutes? Check your spam folder, or try again.</T>
            <Button label="Back to sign in" onPress={() => router.back()} full />
            <Button kind="text" label="Send again" onPress={() => setSent(false)} />
          </>
        ) : (
          <>
            <T kind="body" color={colors.textSecondary}>Enter your university email and we’ll send you a link to set a new password.</T>
            {!!formError && <Banner tone="error" title="Link not sent" body={formError} />}
            <Field label="University email" value={email} onChangeText={(v) => { setEmail(v); setError(''); }} placeholder="name@nu.edu.pk" autoCapitalize="none"
              keyboardType="email-address" autoComplete="email" error={error} onSubmitEditing={submit} />
            <Button label="Send reset link" onPress={submit} loading={loading} full />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

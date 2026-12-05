import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Field, T, TopBar } from '@/components/ui';
import { useApp } from '@/store/app';
import { useToast } from '@/components/Toast';
import { colors, space } from '@/theme';

const EMAIL = /^[^\s@]+@([a-z]+\.)?nu\.edu\.pk$/i;
const ROLL = /^\d{2}[A-Z]-\d{4}$/;
type Errs = Partial<Record<'name' | 'roll' | 'email' | 'password' | 'confirm', string>>;

// S-01b Sign up — students only. Other roles get accounts from the university.
export default function SignUp() {
  const { signUp } = useApp();
  const toast = useToast();
  const [f, setF] = useState({ name: '', roll: '', email: '', password: '', confirm: '' });
  const [errs, setErrs] = useState<Errs>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => { setF((p) => ({ ...p, [k]: k === 'roll' ? v.toUpperCase() : v })); setErrs((e) => ({ ...e, [k]: undefined })); };

  const check = (k: keyof typeof f, all = f): string | undefined => {
    const v = all[k].trim();
    if (k === 'name') return v.length < 3 ? 'Enter your full name.' : undefined;
    if (k === 'roll') return !ROLL.test(v) ? 'Use the format 24F-1234.' : undefined;
    if (k === 'email') return !EMAIL.test(v) ? 'Use your university email, e.g. f240813@cfd.nu.edu.pk.' : undefined;
    if (k === 'password') return v.length < 8 || !/\d/.test(v) ? 'Use at least 8 characters, including a number.' : undefined;
    if (k === 'confirm') return !v ? 'Type your password again.' : v !== all.password ? 'Passwords don’t match.' : undefined;
  };
  const blur = (k: keyof typeof f) => () => f[k] && setErrs((e) => ({ ...e, [k]: check(k) }));
  const submit = async () => {
    setFormError('');
    const e: Errs = {}; (Object.keys(f) as (keyof typeof f)[]).forEach((k) => { const m = check(k); if (m) e[k] = m; });
    setErrs(e); if (Object.keys(e).length) return;
    setLoading(true);
    try { await signUp({ name: f.name.trim(), rollNo: f.roll.trim(), email: f.email.trim(), password: f.password, department: 'BS Computer Science' }); toast({ text: 'Account created. Welcome!' }); router.replace('/guide'); }
    catch (err) { setFormError((err as Error).message === 'offline' ? 'No internet connection. Your details are still here — try again.' : (err as Error).message); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title="Create student account" back actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
          <Banner tone="info" title="Students only" body="Teachers, event admins and university staff are given accounts by the university. Use Sign in instead." />
          {!!formError && <Banner tone="error" title="Couldn’t create your account" body={formError} />}
          <Field label="Full name" value={f.name} onChangeText={set('name')} onBlur={blur('name')} placeholder="e.g. Areeba Naveed" autoComplete="name" error={errs.name} />
          <Field label="Roll number" value={f.roll} onChangeText={set('roll')} onBlur={blur('roll')} placeholder="24F-1234" autoCapitalize="characters" error={errs.roll} help="As printed on your student card." />
          <Field label="University email" value={f.email} onChangeText={set('email')} onBlur={blur('email')} placeholder="f240813@cfd.nu.edu.pk" autoCapitalize="none" keyboardType="email-address" error={errs.email} />
          <Field label="Password" value={f.password} onChangeText={set('password')} onBlur={blur('password')} placeholder="At least 8 characters" secure error={errs.password} help="At least 8 characters, including a number." />
          <Field label="Confirm password" value={f.confirm} onChangeText={set('confirm')} onBlur={blur('confirm')} placeholder="Type it again" secure error={errs.confirm} />
          <Button label="Create account" onPress={submit} loading={loading} full />
          <T kind="caption" color={colors.textSecondary} center>Already have an account?</T>
          <Button kind="text" label="Sign in" onPress={() => router.replace('/sign-in')} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

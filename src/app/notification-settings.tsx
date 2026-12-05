import { useEffect, useState } from 'react';
import { BackHandler, Linking, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Card, Chip, Dialog, Row, Section, SelectField, Skeleton, StickyBar, T, ToggleRow, TopBar } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { defaultPrefs, PREF_CATEGORIES, PREF_TIMES, Prefs, REMINDER_OPTIONS, SummaryMode } from '@/data/mock';
import { colors, space } from '@/theme';

const SUMMARY: SummaryMode[] = ['Daily', 'Weekly', 'Off'];
const toMin = (t: string) => {
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(t);
  return m ? ((+m[1] % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + +m[2] : 0;
};
// True when time t falls inside quiet hours (which may run past midnight, e.g. 11:00 PM to 7:00 AM).
const inQuiet = (t: string, from: string, to: string) => {
  const [x, a, b] = [toMin(t), toMin(from), toMin(to)];
  return a < b ? x >= a && x < b : x >= a || x < b;
};
const same = (a: Prefs, b: Prefs) => JSON.stringify(a) === JSON.stringify(b);

// Profile → Notification preferences: categories, summary schedule and quiet hours.
// States: loading, offline (saved settings kept on the phone are shown), empty (never saved → recommended settings),
// validation, disabled Save (no changes), saving, save error with retry, saved + Undo.
export default function NotificationSettings() {
  const { user, prefs, savePrefs, restorePrefs, offline, notifBlocked } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);
  const role = user?.role ?? 'student';
  const saved = user ? prefs[user.id] : undefined;
  const baseline = saved ?? defaultPrefs(role);
  const [f, setF] = useState<Prefs>(baseline);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [leave, setLeave] = useState(false);
  const dirty = !same(f, baseline);

  // Android back button asks before throwing away unsaved changes (same rule as the top-bar back arrow).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (dirty) { setLeave(true); return true; } return false; });
    return () => sub.remove();
  }, [dirty]);

  const cats = PREF_CATEGORIES[role];
  const allOff = cats.every((c) => !f.categories[c.key]);
  const quietErr = f.quiet && f.quietFrom === f.quietTo ? 'Start and end must be different times.' : undefined;
  const summaryInQuiet = f.summary !== 'Off' && f.quiet && !quietErr && inQuiet(f.summaryTime, f.quietFrom, f.quietTo);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => { setF((p) => ({ ...p, [k]: v })); setFormErr(''); };
  const toggleReminder = (r: string) => set('reminders', f.reminders.includes(r) ? f.reminders.filter((x) => x !== r) : REMINDER_OPTIONS.filter((x) => x === r || f.reminders.includes(x)));

  const save = async () => {
    if (quietErr) return;
    const before = saved;
    setBusy(true); setFormErr('');
    try {
      await savePrefs(f);
      toast({ text: 'Preferences saved', action: { label: 'Undo', onPress: () => { restorePrefs(before); setF(before ?? defaultPrefs(role)); } } });
    } catch (e) {
      setFormErr(isOffline(e) ? 'No internet connection. Your choices are still here — tap Save to try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };
  const close = () => (dirty ? setLeave(true) : router.back());

  const when = f.summary === 'Daily' ? `Every day at ${f.summaryTime}.` : f.summary === 'Weekly' ? `Every Sunday at ${f.summaryTime}.` : 'Each update arrives on its own, as it happens.';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="Notification preferences" back onBack={close} actions={false} />
      {loading ? <View style={{ padding: space.l }}><Skeleton lines={3} message="Loading your preferences…" /></View> : (
        <>
          <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }}>
            {/* Permission denied: settings still save, but the phone blocks every alert until notifications are allowed. */}
            {notifBlocked && <Banner tone="error" title="Notifications are turned off for this app" body="Your phone is blocking all alerts from University Life, even urgent class changes. Allow notifications in your phone’s Settings."
              action={<Button kind="text" label="Open phone settings" onPress={() => { Linking.openSettings().catch(() => toast({ text: 'Open Settings → Apps → University Life → Notifications.', tone: 'info' })); }} style={{ alignSelf: 'flex-start', marginLeft: -12, minHeight: 40 }} />} />}
            {!!formErr && <Banner tone="error" title="Couldn’t save preferences" body={formErr} />}
            {offline && !formErr && <Banner tone="warning" title="You’re offline" body="These are the settings saved on this phone. You can change them, but they can only be saved when you’re back online." />}
            {!saved && !formErr && <Banner tone="info" title="You haven’t set your preferences yet" body="We’ve turned on the recommended settings below. Change anything you like, then tap Save." />}

            <Section title="What to notify me about">
              <Card style={{ paddingVertical: space.s, gap: 2 }}>
                {cats.map((c) => <ToggleRow key={c.key} label={c.label} help={c.help} value={!!f.categories[c.key]} onChange={(v) => set('categories', { ...f.categories, [c.key]: v })} />)}
              </Card>
              {allOff && <Banner tone="warning" title="Only urgent alerts will reach you" body="You turned off every category. You’ll still get one alert if a class is cancelled or moves room." />}
            </Section>

            <Section title="Summary">
              <T kind="caption" color={colors.textSecondary}>Get one summary instead of many separate alerts.</T>
              <Row gap={8} style={{ flexWrap: 'wrap' }}>{SUMMARY.map((m) => <Chip key={m} label={m} selected={f.summary === m} onPress={() => set('summary', m)} />)}</Row>
              {f.summary !== 'Off' && <SelectField label="Summary time" value={f.summaryTime} options={PREF_TIMES} onChange={(v) => set('summaryTime', v)} sheetTitle="Send my summary at" />}
              <T kind="caption" color={colors.textSecondary}>{when}</T>
              {summaryInQuiet && <Banner tone="info" title="Summary time is during quiet hours" body={`It will arrive at ${f.quietTo}, when quiet hours end. Pick an earlier time to get it the same evening.`} />}
            </Section>

            {role === 'student' && (
              <Section title="Deadline reminders">
                <T kind="caption" color={colors.textSecondary}>When should we remind you about assignments and quizzes? Reminders stop once you submit.</T>
                <Row gap={8} style={{ flexWrap: 'wrap' }}>{REMINDER_OPTIONS.map((r) => <Chip key={r} label={r} selected={f.reminders.includes(r)} onPress={() => toggleReminder(r)} />)}</Row>
                {f.reminders.length === 0 && <T kind="caption" color={colors.textSecondary}>No reminders. You’ll still see due dates on Home and in Calendar.</T>}
              </Section>
            )}

            <Section title="Quiet hours">
              <Card style={{ paddingVertical: space.s, gap: space.s }}>
                <ToggleRow label="Pause notifications at night" help="Nothing is sent between these times." value={f.quiet} onChange={(v) => set('quiet', v)} />
                {f.quiet && (
                  <Row gap={10} style={{ alignItems: 'flex-start', paddingBottom: space.s }}>
                    <View style={{ flex: 1 }}><SelectField label="From" icon={null} value={f.quietFrom} options={PREF_TIMES} onChange={(v) => set('quietFrom', v)} sheetTitle="Quiet hours start at" error={quietErr} /></View>
                    <View style={{ flex: 1 }}><SelectField label="To" icon={null} value={f.quietTo} options={PREF_TIMES} onChange={(v) => set('quietTo', v)} sheetTitle="Quiet hours end at" /></View>
                  </Row>
                )}
              </Card>
            </Section>

            {(role === 'student' || role === 'teacher') && (
              <Banner tone="info" title="Urgent class changes always reach you" body="If a class is cancelled or moves room, you get one alert, even in quiet hours or summary mode." />
            )}
            <Button kind="text" label="Use recommended settings" onPress={() => { setF(defaultPrefs(role)); setFormErr(''); }} disabled={same(f, defaultPrefs(role))} />
          </ScrollView>
          <StickyBar>
            <Button label={dirty ? 'Save preferences' : saved ? 'Saved' : 'Save preferences'} icon={!dirty && saved ? 'check' : undefined} onPress={save} loading={busy}
              disabled={(!dirty && !!saved) || !!quietErr} style={{ flex: 1 }} accessibilityHint={!dirty && saved ? 'Change a setting to save again' : undefined} />
          </StickyBar>
        </>
      )}
      <Dialog visible={leave} title="Discard changes?" body="Your changes to notification preferences haven’t been saved." confirmLabel="Discard" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }} />
    </SafeAreaView>
  );
}

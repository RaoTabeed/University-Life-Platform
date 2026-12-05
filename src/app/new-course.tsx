import { useState } from 'react';
import { ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Field, StickyBar, T, TopBar } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { useApp } from '@/store/app';
import { colors, space } from '@/theme';

// Teacher: create a course (like "Create class" in Google Classroom).
export default function NewCourse() {
  const { addCourse, courses } = useApp();
  const toast = useToast();
  const [f, setF] = useState({ code: '', name: '', section: '', room: '' });
  const [errs, setErrs] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const set = (k: keyof typeof f) => (v: string) => { setF((p) => ({ ...p, [k]: k === 'code' || k === 'section' ? v.toUpperCase() : v })); setErrs((e) => ({ ...e, [k]: undefined })); };
  const check = (k: keyof typeof f) => {
    const v = f[k].trim();
    if (k === 'code') return !/^[A-Z]{2,3}\d{4}$/.test(v) ? 'Use the format CS3014.' : courses.some((c) => c.code === v && c.section === f.section.trim()) ? 'This course and section already exist.' : undefined;
    if (k === 'name') return v.length < 3 ? 'Enter the course name.' : undefined;
    if (k === 'section') return !/^[A-Z]{3}-\d[A-Z]$/.test(v) ? 'Use the format BCS-5E.' : undefined;
  };
  const save = async () => {
    const e: Record<string, string | undefined> = {}; (['code', 'name', 'section'] as const).forEach((k) => { e[k] = check(k); });
    setErrs(e); if (Object.values(e).some(Boolean)) return;
    setBusy(true); setFormErr('');
    try { const c = await addCourse({ code: f.code.trim(), name: f.name.trim(), section: f.section.trim(), room: f.room.trim() || 'Room not set' }); toast({ text: `${c.code} created` }); router.replace(`/course/${c.id}`); }
    catch { setFormErr('No internet connection. Your details are still here — try again.'); }
    finally { setBusy(false); }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <TopBar title="New course" back actions={false} />
      <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
        {!!formErr && <Banner tone="error" title="Not created" body={formErr} />}
        <Field label="Course code" value={f.code} onChangeText={set('code')} onBlur={() => f.code && setErrs((e) => ({ ...e, code: check('code') }))} placeholder="CS3014" autoCapitalize="characters" error={errs.code} />
        <Field label="Course name" value={f.name} onChangeText={set('name')} onBlur={() => f.name && setErrs((e) => ({ ...e, name: check('name') }))} placeholder="Applied HCI" error={errs.name} />
        <Field label="Section" value={f.section} onChangeText={set('section')} onBlur={() => f.section && setErrs((e) => ({ ...e, section: check('section') }))} placeholder="BCS-5E" autoCapitalize="characters" error={errs.section} />
        <Field label="Room (optional)" value={f.room} onChangeText={set('room')} placeholder="Room 303" />
        <T kind="caption" color={colors.textSecondary}>Students in this section are added automatically from the timetable.</T>
      </ScrollView>
      <StickyBar><Button kind="secondary" label="Cancel" onPress={() => router.back()} style={{ flex: 1 }} /><Button label="Create course" onPress={save} loading={busy} style={{ flex: 1 }} /></StickyBar>
    </SafeAreaView>
  );
}

import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { Banner, Button, Card, Dialog, EmptyState, Field, IconBox, Row, Section, Skeleton, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { ACCEPTED_FILES, checkFile, daysFromToday, formatSize, isPastDue, PickedFile } from '@/data/mock';
import { colors, font, radius, space } from '@/theme';

const inDays = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
const sizeLabel = (b: number) => (b >= 0 ? formatSize(b) : 'Size unknown');
const NOTE_MAX = 200;

// Assignment details and submission: read → choose a permitted file → review → turn in → recorded status.
// States: loading, not found, offline (read-only), closed (past due), wrong file / too big / empty, uploading with progress,
// upload error (file kept, retry never duplicates), turned in, unsubmit (confirm).
export default function AssignmentDetails() {
  const { id, course } = useLocalSearchParams<{ id: string; course?: string }>();
  const { courses, user, submissions, submitAssignment, unsubmit, offline } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);

  const c = courses.find((x) => x.id === course) ?? courses.find((x) => x.items.some((i) => i.id === id));
  const item = c?.items.find((i) => i.id === id && i.type === 'assignment');
  const sub = user ? submissions[`${user.id}:${id}`] : undefined;
  const closed = !!item?.due && isPastDue(item.due);

  const [file, setFile] = useState<PickedFile | null>(null);
  const [fileErr, setFileErr] = useState('');
  const [note, setNote] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [leave, setLeave] = useState(false);
  const noteErr = note.trim().length > NOTE_MAX ? `Keep your note under ${NOTE_MAX} characters (${note.trim().length} now).` : undefined;
  const dirty = !sub && (!!file || !!note.trim());
  const uploading = progress !== null;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (dirty && !uploading) { setLeave(true); return true; } return uploading; });
    return () => sub.remove();
  }, [dirty, uploading]);

  if (loading) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><TopBar title="Assignment" back actions={false} /><View style={{ padding: space.l }}><Skeleton lines={2} message="Loading assignment…" /></View></SafeAreaView>;
  if (!c || !item) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar title="Assignment" back actions={false} />
        <View style={{ padding: space.l }}><EmptyState icon="assignment" title="Assignment not found" body="Your teacher may have removed it." actionLabel="Back" onAction={() => (router.canGoBack() ? router.back() : router.replace('/student/courses'))} /></View>
      </SafeAreaView>
    );
  }

  const days = item.due ? daysFromToday(item.due) : null;
  const status = sub ? <Tag tone="success" label="Turned in" />
    : closed ? <Tag tone="error" label="Missing — closed" />
    : days !== null && days <= 2 ? <Tag tone="error" label={`Due ${inDays(days)}`} />
    : days !== null ? <Tag tone="neutral" label={`Due ${inDays(days)}`} /> : null;

  const pick = async () => {
    setFileErr(''); setFormErr('');
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple: false, copyToCacheDirectory: false });
      if (r.canceled || !r.assets?.length) return; // user closed the picker: nothing changes
      const a = r.assets[0];
      const f: PickedFile = { name: a.name, size: a.size ?? -1, mimeType: a.mimeType };
      const problem = checkFile(f);
      if (problem) { setFileErr(problem); return; } // a previously chosen valid file stays selected
      setFile(f);
    } catch {
      setFileErr('Couldn’t open your files. Check the app is allowed to access storage, then try again.');
    }
  };
  const turnIn = async () => {
    if (!file) return;
    setConfirm(false); setFormErr(''); setProgress(0);
    try {
      await submitAssignment(c.id, item.id, file, note.trim(), setProgress);
      setFile(null); setNote('');
      toast({ text: 'Turned in — your teacher can see it now' });
    } catch (e) {
      setFormErr(isOffline(e) ? 'No internet connection. Your work was not turned in. Your file is still selected — tap Turn in to try again.' : (e as Error).message);
    } finally { setProgress(null); }
  };
  const undo = async () => {
    setConfirmUndo(false); setBusy(true); setFormErr('');
    try {
      await unsubmit(item.id);
      toast({ text: `Unsubmitted — turn it in again before ${item.due}`, tone: 'info' });
    } catch (e) {
      setFormErr(isOffline(e) ? 'No internet connection. Your work is still turned in — try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title="Assignment" back onBack={() => (uploading ? undefined : dirty ? setLeave(true) : router.back())} actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
          <T kind="caption" color={colors.textSecondary}>{c.code} {c.name}</T>
          <T kind="h1">{item.title}</T>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>{status}{!!item.points && <T kind="caption" color={colors.textSecondary}>{item.points} points</T>}</Row>
          <Card style={{ gap: space.s }}>
            <Row gap={10}><Icon name="clock" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>Due {item.due}</T></Row>
            <Row gap={10}><Icon name="person" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>Posted {item.posted}</T></Row>
          </Card>

          <Section title="Instructions">
            <T kind="body">{item.details}</T>
            {!!item.link && <Row gap={8}><Icon name="link" size={18} color={colors.primary} /><T kind="body" color={colors.primary}>{item.link}</T></Row>}
          </Section>

          {!!formErr && <Banner tone="error" title={sub ? 'Couldn’t unsubmit' : 'Not turned in'} body={formErr} />}
          {offline && !sub && !closed && !formErr && <Banner tone="warning" title="You’re offline" body="You can read the instructions and choose your file. Turning in needs an internet connection." />}

          <Section title="Your work">
            {sub ? (
              <>
                <FileCard file={sub.file} caption={`Turned in ${sub.at}`} tone="success" />
                {!!sub.note && <T kind="caption" color={colors.textSecondary}>Your note: “{sub.note}”</T>}
                <T kind="caption" color={colors.textSecondary}>Deadline reminders for this assignment are now off.{closed ? '' : ' You can unsubmit until the due time if you need to change your file.'}</T>
              </>
            ) : closed ? (
              <Banner tone="error" title="Submissions closed" body={`The due time was ${item.due}. Contact your teacher if you need an extension.`} />
            ) : (
              <>
                <T kind="caption" color={colors.textSecondary}>Accepted: {ACCEPTED_FILES.label} · up to {formatSize(ACCEPTED_FILES.maxBytes)}</T>
                {file ? (
                  <>
                    <FileCard file={file} caption="Ready to turn in" tone="info" />
                    <Row gap={8}>
                      <Button kind="text" label="Change file" onPress={pick} disabled={uploading} />
                      <Button kind="text" label="Remove file" onPress={() => { setFile(null); setFileErr(''); }} disabled={uploading} />
                    </Row>
                  </>
                ) : (
                  <Button kind="secondary" label="Add your file" icon="plus" onPress={pick} full accessibilityHint={`Opens your files. ${ACCEPTED_FILES.label}, up to ${formatSize(ACCEPTED_FILES.maxBytes)}`} />
                )}
                {!!fileErr && (
                  <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
                    <Icon name="error" size={16} color={colors.error} /><T kind="caption" color={colors.error} style={{ flex: 1 }}>{fileErr}</T>
                  </View>
                )}
                <Field label="Note to your teacher (optional)" value={note} onChangeText={(v) => { setNote(v); setFormErr(''); }} placeholder="e.g. I used the second dataset" multiline
                  error={noteErr} help={`Up to ${NOTE_MAX} characters.`} editable={!uploading} />
                {uploading && (
                  <View accessibilityRole="progressbar" accessibilityLabel={`Uploading, ${progress} percent`} style={{ gap: 6 }}>
                    <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.divider, overflow: 'hidden' }}>
                      <View style={{ width: `${progress}%`, height: 8, backgroundColor: colors.primary, borderRadius: radius.control }} />
                    </View>
                    <T kind="caption" color={colors.textSecondary}>Uploading {file?.name}… {progress}%</T>
                  </View>
                )}
              </>
            )}
          </Section>
        </ScrollView>
        <StickyBar>
          {sub ? (
            <Button kind="secondary" label="Unsubmit" onPress={() => setConfirmUndo(true)} loading={busy} disabled={closed} style={{ flex: 1 }} accessibilityHint={closed ? 'Not possible after the due time' : undefined} />
          ) : closed ? (
            <Button label="Submissions closed" disabled style={{ flex: 1 }} />
          ) : (
            <Button label="Turn in" icon="check" onPress={() => setConfirm(true)} loading={uploading} disabled={!file || !!noteErr} style={{ flex: 1 }}
              accessibilityHint={!file ? 'Add a file first' : undefined} />
          )}
        </StickyBar>
      </KeyboardAvoidingView>
      <Dialog visible={confirm} title="Turn in your work?" body={file ? `${file.name} (${sizeLabel(file.size)}) for ${item.title}.\n\nYou can unsubmit until the due time if you need to change it.` : ''}
        confirmLabel="Turn in" cancelLabel="Not yet" onCancel={() => setConfirm(false)} onConfirm={turnIn} />
      <Dialog visible={confirmUndo} title="Unsubmit this work?" body={`Your file will be removed and the assignment will show as not turned in. Turn it in again before ${item.due}.`}
        confirmLabel="Unsubmit" cancelLabel="Keep it turned in" danger onCancel={() => setConfirmUndo(false)} onConfirm={undo} />
      <Dialog visible={leave} title="Discard your file?" body="You haven’t turned this in yet. Your file and note will be removed." confirmLabel="Discard" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }} />
    </SafeAreaView>
  );
}

function FileCard({ file, caption, tone }: { file: PickedFile; caption: string; tone: 'success' | 'info' }) {
  return (
    <Card style={{ padding: 12 }} accessibilityLabel={`${file.name}, ${sizeLabel(file.size)}. ${caption}`}>
      <Row>
        <IconBox name="doc" bg={tone === 'success' ? colors.successTint : colors.primaryTint} fg={tone === 'success' ? colors.success : colors.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="title" numberOfLines={1} style={{ fontFamily: font.semibold }}>{file.name}</T>
          <T kind="caption" color={colors.textSecondary}>{sizeLabel(file.size)} · {caption}</T>
        </View>
        {tone === 'success' && <Icon name="checkCircle" color={colors.success} />}
      </Row>
    </Card>
  );
}

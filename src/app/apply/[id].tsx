import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Card, Dialog, EmptyState, Field, Row, Section, SelectField, Skeleton, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { APP_STATUS } from '@/components/screens';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { checkPhone, cleanPhone, daysFromToday, HOURS_OPTIONS, isPastDue, RECRUITMENT, SOCIETIES } from '@/data/mock';
import { colors, font, space } from '@/theme';

const WHY_MIN = 30;
const WHY_MAX = 400;
const inDays = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);

// Recruitment application: read the role → fill details → review → send → saved status (pending / accepted / not selected).
// States: loading, not found, closed, offline, validation, sending, send error (form kept), duplicate, pending (withdraw), accepted, declined.
export default function ApplyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, applications, apply, withdrawApplication, offline } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);

  const round = RECRUITMENT.find((r) => r.id === id);
  const society = SOCIETIES.find((s) => s.id === round?.societyId);
  const mine = applications.find((a) => a.roundId === id && a.userId === user?.id);
  const closed = !!round && isPastDue(round.closes);

  const [phone, setPhone] = useState('');
  const [hours, setHours] = useState('');
  const [why, setWhy] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [leave, setLeave] = useState(false);

  const whyLen = why.trim().length;
  const errors = {
    phone: checkPhone(phone),
    hours: hours ? undefined : 'Choose how many hours you can give.',
    why: whyLen === 0 ? 'Tell the society why you want this role.' : whyLen < WHY_MIN ? `Write at least ${WHY_MIN} characters (${whyLen} now) — a sentence or two is enough.` : whyLen > WHY_MAX ? `Keep it under ${WHY_MAX} characters (${whyLen} now).` : undefined,
  };
  const show = (k: keyof typeof errors) => ((tried || touched[k]) ? errors[k] : undefined);
  const dirty = !mine && (!!phone || !!hours || !!why.trim());

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (dirty && !busy) { setLeave(true); return true; } return busy; });
    return () => sub.remove();
  }, [dirty, busy]);

  const shell = (body: React.ReactNode) => (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><TopBar title="Recruitment" back actions={false} /><View style={{ padding: space.l }}>{body}</View></SafeAreaView>
  );
  if (loading) return shell(<Skeleton lines={2} message="Loading role details…" />);
  if (!round || !society) return shell(<EmptyState icon="groups" title="Role not found" body="The society may have removed this role." actionLabel="Back" onAction={() => router.back()} />);

  const days = daysFromToday(round.closes);
  const status = mine ? <Tag tone={APP_STATUS[mine.status].tone} label={APP_STATUS[mine.status].label} />
    : closed ? <Tag tone="neutral" label="Closed" />
    : <Tag tone={days !== null && days <= 2 ? 'error' : 'info'} label={`Closes ${inDays(days ?? 0)}`} />;

  const review = () => {
    setTried(true); setFormErr('');
    if (errors.phone || errors.hours || errors.why) return;
    setConfirm(true);
  };
  const send = async () => {
    setConfirm(false); setBusy(true); setFormErr('');
    try {
      await apply(round.id, { phone: cleanPhone(phone), hours, why: why.trim() });
      toast({ text: `Application sent — ${society.name} will reply here` });
    } catch (e) {
      setFormErr(isOffline(e) ? 'No internet connection. Your application was not sent. Your answers are still here — try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };
  const withdraw = async () => {
    if (!mine) return;
    setConfirmWithdraw(false); setBusy(true); setFormErr('');
    try {
      await withdrawApplication(mine.id);
      toast({ text: closed ? 'Application withdrawn' : `Application withdrawn — you can apply again until ${round.closes}`, tone: 'info' });
    } catch (e) {
      setFormErr(isOffline(e) ? 'No internet connection. Your application is still with the society — try again.' : (e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title="Recruitment" back onBack={() => (busy ? undefined : dirty ? setLeave(true) : router.back())} actions={false} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.m, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
          <T kind="caption" color={colors.textSecondary}>{society.name}</T>
          <T kind="h1">{round.role}</T>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>{status}<T kind="caption" color={colors.textSecondary}>{round.seats} places</T></Row>
          <Card style={{ gap: space.s }}>
            <Row gap={10}><Icon name="clock" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{closed ? 'Closed' : 'Closes'} {round.closes}</T></Row>
            <Row gap={10}><Icon name="person" size={20} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>Replies come from {society.lead}</T></Row>
          </Card>
          <Section title="About the role"><T kind="body">{round.about}</T></Section>

          {!!formErr && <Banner tone="error" title={mine ? 'Not withdrawn' : 'Application not sent'} body={formErr} />}

          {mine ? (
            <Section title="Your application">
              {mine.status === 'pending' && <Banner tone="info" title="Waiting for the society" body={`Sent ${mine.at}. ${society.name} usually replies within a week. You’ll get a notification.`} />}
              {mine.status === 'accepted' && <Banner tone="success" title="You’re in" body={`${society.name} accepted your application. They will contact you on ${mine.phone}.`} />}
              {mine.status === 'declined' && <Banner tone="error" title="Not selected this time" body={mine.reason || 'The society chose other applicants for this round. You can apply again in the next round.'} />}
              <Card style={{ gap: space.s }}>
                <Detail label="Mobile number" value={mine.phone} />
                <Detail label="Time each week" value={mine.hours} />
                <Detail label="Why you want this role" value={mine.why} />
              </Card>
            </Section>
          ) : closed ? (
            <Banner tone="error" title="Applications closed" body={`Applications for this role closed on ${round.closes}. Join ${society.name} to hear about the next round first.`} />
          ) : (
            <Section title="Your application">
              {offline && <Banner tone="warning" title="You’re offline" body="You can fill in the form now. Sending it needs an internet connection." />}
              <Card style={{ gap: 4 }} accessibilityLabel={`Sent with your account: ${user?.name}, ${user?.rollNo}, ${user?.email}`}>
                <T kind="overline" color={colors.textSecondary}>SENT WITH YOUR ACCOUNT</T>
                <T kind="title">{user?.name}</T>
                <T kind="caption" color={colors.textSecondary}>{user?.rollNo} · {user?.email}</T>
              </Card>
              <Field label="Mobile number" value={phone} onChangeText={(v) => { setPhone(v); setFormErr(''); }} onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                placeholder="03001234567" keyboardType="phone-pad" maxLength={14} error={show('phone')} help="The society uses this to contact you." editable={!busy} />
              <SelectField label="Time you can give" value={hours} options={HOURS_OPTIONS} onChange={(v) => { setHours(v); setFormErr(''); }} error={show('hours')} sheetTitle="Hours each week" disabled={busy} />
              <Field label="Why do you want this role?" value={why} onChangeText={(v) => { setWhy(v); setFormErr(''); }} onBlur={() => setTouched((t) => ({ ...t, why: true }))} multiline
                placeholder="e.g. what you have done before and when you are free" error={show('why')} help={`${whyLen} of ${WHY_MAX} characters · at least ${WHY_MIN}`} editable={!busy} />
            </Section>
          )}
        </ScrollView>
        {mine ? (
          mine.status === 'pending' ? (
            <StickyBar><Button kind="secondary" label="Withdraw application" onPress={() => setConfirmWithdraw(true)} loading={busy} style={{ flex: 1 }} /></StickyBar>
          ) : null
        ) : (
          <StickyBar>
            {closed ? <Button label="Applications closed" disabled style={{ flex: 1 }} />
              : <Button label="Review and send" icon="check" onPress={review} loading={busy} style={{ flex: 1 }} accessibilityHint="Shows your answers before sending" />}
          </StickyBar>
        )}
      </KeyboardAvoidingView>
      <Dialog visible={confirm} title="Send your application?" confirmLabel="Send application" cancelLabel="Edit" onCancel={() => setConfirm(false)} onConfirm={send}
        body={`${round.role} · ${society.name}\n\nMobile: ${cleanPhone(phone)}\nTime: ${hours}\n\n“${why.trim()}”\n\nYou can withdraw it while it is pending.`} />
      <Dialog visible={confirmWithdraw} title="Withdraw your application?" danger confirmLabel="Withdraw" cancelLabel="Keep it"
        body={closed ? `Applications have closed, so you won’t be able to apply again for this round.` : `The society won’t see it any more. You can apply again until ${round.closes}.`}
        onCancel={() => setConfirmWithdraw(false)} onConfirm={withdraw} />
      <Dialog visible={leave} title="Discard your answers?" body="Your application hasn’t been sent." confirmLabel="Discard" cancelLabel="Keep editing" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }} />
    </SafeAreaView>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <T kind="caption" color={colors.textSecondary} style={{ fontFamily: font.semibold }}>{label}</T>
      <T kind="body">{value}</T>
    </View>
  );
}

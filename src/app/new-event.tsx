import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Button, Card, Chip, ChipRow, Dialog, EmptyState, Field, Row, StickyBar, T, Tag, TopBar } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { isOffline, useApp } from '@/store/app';
import { addDays, AUDIENCES, clashLabel, dayLabel, DURATIONS, estimateClashes, EVENT_DAYS, MIN_COHORT, parseDay, TIME_SLOTS, VENUES } from '@/data/mock';
import { colors, font, radius, space } from '@/theme';

const STEPS = ['Details', 'Choose a time', 'Review'];
type Slot = { date: string; time: string };
type DetailErrs = Partial<Record<'title' | 'about' | 'capacity', string>>;

// Create event: 3-step wizard (Details → Choose a time → Review) with clash-count bars in step 2.
// Back never loses values; drafts and rejected events reopen here for editing.
export default function NewEvent() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { events, saveEvent } = useApp();
  const toast = useToast();
  const existing = id ? events.find((e) => e.id === id) : undefined;

  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    title: existing?.title ?? '', about: existing?.about ?? '', venue: existing?.venue ?? VENUES[0],
    duration: existing?.duration ?? '90 min', audience: existing?.audience ?? 'All BS students', capacity: String(existing?.capacity ?? 100),
  });
  const [slots, setSlots] = useState<Slot[]>(existing?.options?.length ? existing.options.map(({ date, time }) => ({ date, time })) : [{ date: '', time: '' }, { date: '', time: '' }]);
  const [picked, setPicked] = useState<number | null>(null);
  const [errs, setErrs] = useState<DetailErrs>({});
  const [slotErrs, setSlotErrs] = useState<string[]>([]);
  const [busy, setBusy] = useState<null | 'draft' | 'submit'>(null);
  const [formErr, setFormErr] = useState('');
  const [leave, setLeave] = useState(false);
  const [touched, setTouched] = useState(false);

  const set = (k: keyof typeof f) => (v: string) => { setF((p) => ({ ...p, [k]: v })); setErrs((e) => ({ ...e, [k]: undefined })); setTouched(true); };
  const total = AUDIENCES[f.audience] ?? 50;
  const small = total < MIN_COHORT; // counts hidden: the organiser compares times without any numbers
  const options = useMemo(() => slots.map((s) => ({ ...s, clashes: s.date && s.time ? estimateClashes(s.date, s.time, f.audience) : -1 })), [slots, f.audience]);
  const complete = options.filter((o) => o.clashes >= 0);
  const fewest = complete.length ? Math.min(...complete.map((o) => o.clashes)) : -1;
  // With counts hidden, the first complete time is the default so the choice doesn't leak which time has fewer clashes.
  const chosen = picked !== null && options[picked]?.clashes >= 0 ? picked : options.findIndex((o) => (small ? o.clashes >= 0 : o.clashes === fewest));

  if (existing && (existing.status === 'pending' || existing.status === 'approved')) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <TopBar title="Edit event" back actions={false} />
        <View style={{ padding: space.l }}>
          <EmptyState icon="info" title="This event can’t be edited now" body={existing.status === 'pending' ? 'It is waiting for Student Affairs. You can edit it if it is not approved.' : 'It is approved and open for registration.'}
            actionLabel="Back to event" onAction={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const checkDetails = () => {
    const e: DetailErrs = {};
    if (f.title.trim().length < 5) e.title = 'Give the event a title (at least 5 characters).';
    if (f.about.trim().length < 20) e.about = 'Describe the event in a sentence or two (at least 20 characters).';
    const cap = +f.capacity;
    if (!Number.isInteger(cap) || cap < 10 || cap > 500) e.capacity = 'Enter a number of seats from 10 to 500.';
    setErrs(e); return Object.keys(e).length === 0;
  };
  const checkSlots = () => {
    const e = slots.map((s, i) => {
      if (!s.date && !s.time) return 'Choose a day and a time.';
      if (!s.date) return 'Choose a day.';
      if (!s.time) return 'Choose a time.';
      const dup = slots.findIndex((o) => o.date === s.date && o.time === s.time);
      return dup !== i ? `Same as option ${dup + 1} — pick a different time.` : '';
    });
    setSlotErrs(e); return e.every((x) => !x);
  };
  const next = () => {
    if (step === 0 && !checkDetails()) return;
    if (step === 1 && !checkSlots()) return;
    setStep(step + 1);
  };
  const setSlot = (i: number, k: keyof Slot) => (v: string) => {
    setSlots((p) => p.map((s, j) => (j === i ? { ...s, [k]: v } : s))); setSlotErrs((e) => e.map((x, j) => (j === i ? '' : x))); setTouched(true);
  };
  const removeSlot = (i: number) => { setSlots((p) => p.filter((_, j) => j !== i)); setSlotErrs([]); if (picked === i) setPicked(null); };

  const save = async (submit: boolean) => {
    if (submit && (!checkDetails() || !checkSlots())) return;
    if (!submit && f.title.trim().length < 5) { setStep(0); setErrs({ title: 'Give the draft a title so you can find it later.' }); return; }
    setBusy(submit ? 'submit' : 'draft'); setFormErr('');
    try {
      const ev = await saveEvent({
        title: f.title.trim(), about: f.about.trim(), venue: f.venue, duration: f.duration, audience: f.audience, capacity: +f.capacity || 10,
        options: complete.map(({ date, time, clashes }) => ({ date, time, clashes: small ? -1 : clashes })), chosen: Math.max(0, complete.findIndex((o) => o === options[chosen])),
      }, submit, existing?.id);
      toast({ text: submit ? 'Sent for approval — you’ll get a notification when Student Affairs decides' : 'Draft saved' });
      if (existing && router.canGoBack()) router.back(); else router.replace(`/event/${ev.id}`);
    } catch (err) {
      setFormErr(isOffline(err) ? 'No internet connection. Everything you entered is still here — try again.' : (err as Error).message);
    } finally { setBusy(null); }
  };
  const close = () => (touched ? setLeave(true) : router.back());
  const pick = options[chosen];
  const pickDay = pick ? parseDay(pick.date) : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar title={existing ? 'Edit event' : 'Create event'} back onBack={step > 0 ? () => setStep(step - 1) : close} actions={false} />
        <Stepper step={step} />
        <ScrollView contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
          {!!formErr && <Banner tone="error" title={busy === 'draft' ? 'Draft not saved' : 'Not sent'} body={formErr} />}
          {existing?.status === 'rejected' && existing.rejectReason && step < 2 && (
            <Banner tone="error" title="Why it was not approved" body={existing.rejectReason} />
          )}

          {step === 0 && (
            <>
              <Field label="Event title" value={f.title} onChangeText={set('title')} onBlur={() => f.title && checkDetails()} placeholder="e.g. Git and GitHub Workshop" error={errs.title} />
              <Field label="About the event" value={f.about} onChangeText={set('about')} placeholder="What will happen, who it is for, what to bring" multiline error={errs.about}
                help="Students see this on the event page." />
              <ChoiceGroup label="Venue" options={VENUES} value={f.venue} onChange={set('venue')} />
              <ChoiceGroup label="Duration" options={DURATIONS} value={f.duration} onChange={set('duration')} />
              <ChoiceGroup label="Who can attend" options={Object.keys(AUDIENCES)} value={f.audience} onChange={set('audience')} />
              <Field label="Seats" value={f.capacity} onChangeText={set('capacity')} keyboardType="number-pad" error={errs.capacity} help="From 10 to 500." />
            </>
          )}

          {step === 1 && (
            <>
              {small
                ? <Banner tone="info" title="Clash counts hidden for this audience" body={`“${f.audience}” has fewer than ${MIN_COHORT} students, so a count could point to one person. Choose times yourself, or pick a larger audience to see counts.`} />
                : <T kind="body" color={colors.textSecondary}>Suggest 2 or 3 times. The bars show how many students in “{f.audience}” have a class, quiz or deadline then — counts only, never names.</T>}
              {slots.map((s, i) => {
                const o = options[i];
                return (
                  <Card key={i} selected={chosen === i && o.clashes >= 0} style={{ gap: space.m }}>
                    <Row>
                      <T kind="title" style={{ flex: 1 }}>Option {i + 1}</T>
                      {!small && o.clashes >= 0 && o.clashes === fewest && complete.filter((x) => x.clashes === fewest).length === 1 && complete.length > 1 && <Tag tone="success" label="Fewest clashes" />}
                      {i === 2 && <Button kind="text" label="Remove" onPress={() => removeSlot(i)} style={{ marginRight: -12 }} />}
                    </Row>
                    <View style={{ gap: 6 }}><T kind="caption" style={{ fontFamily: font.semibold }}>Day</T><ChipRow options={EVENT_DAYS} value={s.date} onChange={setSlot(i, 'date')} /></View>
                    <View style={{ gap: 6 }}><T kind="caption" style={{ fontFamily: font.semibold }}>Start time</T><ChipRow options={TIME_SLOTS} value={s.time} onChange={setSlot(i, 'time')} /></View>
                    {o.clashes >= 0 ? (small ? <Row gap={6}><Icon name="shield" size={16} color={colors.textSecondary} /><T kind="caption" color={colors.textSecondary}>Counts hidden to protect privacy</T></Row> : <ClashBar count={o.clashes} total={total} />) : null}
                    {!!slotErrs[i] && <Row gap={6}><Icon name="error" size={16} color={colors.error} /><T kind="caption" color={colors.error} style={{ flex: 1 }}>{slotErrs[i]}</T></Row>}
                    {o.clashes >= 0 && complete.length > 1 && (
                      chosen === i
                        ? <Row gap={6}><Icon name="checkCircle" size={18} color={colors.primary} /><T kind="caption" color={colors.primary} style={{ fontFamily: font.semibold }}>Preferred time</T></Row>
                        : <Button kind="text" label="Make this the preferred time" onPress={() => setPicked(i)} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
                    )}
                  </Card>
                );
              })}
              {slots.length < 3 && <Button kind="secondary" icon="plus" label="Add a third time" onPress={() => setSlots((p) => [...p, { date: '', time: '' }])} full />}
            </>
          )}

          {step === 2 && (
            <>
              <Card style={{ gap: 10 }}>
                <Row><T kind="title" style={{ flex: 1 }}>Details</T><Button kind="text" label="Edit" onPress={() => setStep(0)} style={{ marginRight: -12 }} /></Row>
                <T kind="h2">{f.title.trim()}</T>
                <T kind="caption" color={colors.textSecondary}>{f.about.trim()}</T>
                <Info icon="pin" text={f.venue} /><Info icon="clock" text={f.duration} /><Info icon="users" text={`${f.audience} · ${f.capacity} seats`} />
              </Card>
              <Card style={{ gap: 10 }}>
                <Row><T kind="title" style={{ flex: 1 }}>Times</T><Button kind="text" label="Edit" onPress={() => setStep(1)} style={{ marginRight: -12 }} /></Row>
                {options.map((o, i) => (
                  <Row key={i} gap={10}>
                    <Icon name={i === chosen ? 'checkCircle' : 'calendar'} size={18} color={i === chosen ? colors.primary : colors.textSecondary} />
                    <T kind="body" style={{ flex: 1, fontFamily: i === chosen ? font.semibold : font.regular }}>{o.date}, {o.time}{i === chosen ? ' (preferred)' : ''}</T>
                    <T kind="caption" color={colors.textSecondary}>{clashLabel(small ? -1 : o.clashes)}</T>
                  </Row>
                ))}
                {pickDay && <T kind="caption" color={colors.textSecondary}>Registration closes {dayLabel(addDays(pickDay, -1))}, 11:59 PM.</T>}
              </Card>
              <Banner tone="info" title="What happens next" body="Student Affairs reviews your request, usually within 2 working days. You’ll get a notification either way. Students can register once it is approved." />
              <Button kind="text" label="Save as draft instead" onPress={() => save(false)} loading={busy === 'draft'} disabled={!!busy} />
            </>
          )}
        </ScrollView>
        <StickyBar>
          <Button kind="secondary" label={step === 0 ? 'Cancel' : 'Back'} onPress={step === 0 ? close : () => setStep(step - 1)} disabled={!!busy} style={{ flex: 1 }} />
          {step < 2
            ? <Button label="Next" onPress={next} style={{ flex: 1 }} accessibilityHint={`Goes to step ${step + 2}, ${STEPS[step + 1]}`} />
            : <Button label="Send for approval" onPress={() => save(true)} loading={busy === 'submit'} disabled={busy === 'draft'} style={{ flex: 1.4 }} />}
        </StickyBar>
      </KeyboardAvoidingView>
      <Dialog visible={leave} title="Leave without saving?" body="What you entered will be lost. Save it as a draft to finish later." confirmLabel="Discard" danger
        onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); router.back(); }} />
    </SafeAreaView>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <View accessibilityLabel={`Step ${step + 1} of 3, ${STEPS[step]}`} style={{ paddingHorizontal: space.l, paddingBottom: space.s, gap: 8 }}>
      <Row gap={6}>
        {STEPS.map((label, i) => (
          <View key={label} style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: i <= step ? colors.primary : colors.divider }} />
            <Row gap={4}>
              {i < step && <Icon name="check" size={14} color={colors.primary} />}
              <T kind="caption" numberOfLines={1} color={i === step ? colors.text : colors.textSecondary} style={{ fontFamily: i === step ? font.semibold : font.regular }}>{label}</T>
            </Row>
          </View>
        ))}
      </Row>
      <T kind="overline" color={colors.textSecondary}>STEP {step + 1} OF 3</T>
    </View>
  );
}

function ChoiceGroup({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <T kind="caption" style={{ fontFamily: font.semibold }}>{label}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{options.map((o) => <Chip key={o} label={o} selected={o === value} onPress={() => onChange(o)} />)}</View>
    </View>
  );
}

// Clash level is shown with a bar, an icon and words — never colour alone.
function ClashBar({ count, total }: { count: number; total: number }) {
  const share = Math.min(1, count / total);
  const [fg, bg, word, icon] = share <= 0.1 ? [colors.success, colors.successTint, 'Few clashes', 'checkCircle' as const]
    : share <= 0.3 ? [colors.warningText, colors.warningTint, 'Some clashes', 'warning' as const] : [colors.error, colors.errorTint, 'Many clashes', 'error' as const];
  return (
    <View accessible accessibilityLabel={`${word}: ${count} of ${total} students have a clash`} style={{ gap: 6 }}>
      <Row gap={6}><Icon name={icon} size={16} color={fg} /><T kind="caption" color={fg} style={{ fontFamily: font.semibold }}>{word}</T><T kind="caption" color={colors.textSecondary}>· {count} of {total} students</T></Row>
      <View style={{ height: 8, borderRadius: radius.control, backgroundColor: bg, overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(3, share * 100)}%`, height: '100%', backgroundColor: fg }} />
      </View>
    </View>
  );
}

function Info({ icon, text }: { icon: 'pin' | 'clock' | 'users'; text: string }) {
  return <Row gap={10}><Icon name={icon} size={18} color={colors.textSecondary} /><T kind="body" style={{ flex: 1 }}>{text}</T></Row>;
}

import React, { ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator, Animated, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Switch, Text, TextInput,
  TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors, radius, space, type, TOUCH, font } from '@/theme';
import { Icon, IconName } from './Icon';
import { useApp } from '@/store/app';

/* ---------- Text ---------- */
type TextKind = keyof typeof type;
export function T({ kind = 'body', color = colors.text, style, children, numberOfLines, center }: {
  kind?: TextKind; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; center?: boolean;
}) {
  return <Text numberOfLines={numberOfLines} style={[type[kind], { color }, center && { textAlign: 'center' }, style]}>{children}</Text>;
}

/* ---------- Screen wrapper ---------- */
export function Screen({ children, scroll = true, footer, padded = true }: { children: ReactNode; scroll?: boolean; footer?: ReactNode; padded?: boolean }) {
  const body = padded ? { paddingHorizontal: space.l, paddingBottom: space.xl, paddingTop: space.xs, gap: space.m } : undefined;
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? <ScrollView contentContainerStyle={body} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={[{ flex: 1 }, body]}>{children}</View>}
      {footer}
    </SafeAreaView>
  );
}

/* ---------- Top bar (Tab root / Sub-screen) ---------- */
export function TopBar({ title, back, onBack, unread = 0, actions = true, onSearch }: { title: string; back?: boolean; onBack?: () => void; unread?: number; actions?: boolean; onSearch?: () => void }) {
  return (
    <View style={s.topbar}>
      {back && (
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} style={({ pressed }) => [s.iconBtn, { marginLeft: -12 }, pressed && s.pressed]}>
          <Icon name="back" />
        </Pressable>
      )}
      <T kind="h2" style={{ flex: 1 }} numberOfLines={1}>{title}</T>
      {actions && (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Search" onPress={onSearch ?? (() => router.push('/search'))} style={({ pressed }) => [s.iconBtn, pressed && s.pressed]}><Icon name="search" /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Notifications, ${unread} unread`} onPress={() => router.push('/notifications')} style={({ pressed }) => [s.iconBtn, pressed && s.pressed]}>
            <Icon name="bell" />
            {unread > 0 && <View style={s.badge}><Text style={s.badgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
          </Pressable>
        </>
      )}
    </View>
  );
}

/* ---------- Button ---------- */
type BtnKind = 'primary' | 'secondary' | 'text';
export function Button({ label, onPress, kind = 'primary', disabled, loading, icon, style, full, accessibilityHint }: {
  label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; loading?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>; full?: boolean; accessibilityHint?: string;
}) {
  const inactive = disabled || loading;
  const fg = disabled ? colors.disabledText : kind === 'primary' ? '#FFFFFF' : colors.primary;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={inactive} onPress={onPress}
      style={({ pressed }) => [
        s.btn, full && { alignSelf: 'stretch' },
        kind === 'primary' && { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
        kind === 'secondary' && { backgroundColor: pressed ? colors.primaryTint : colors.surface, borderWidth: 1.5, borderColor: colors.primary },
        kind === 'text' && { backgroundColor: pressed ? colors.primaryTint : 'transparent', paddingHorizontal: 12 },
        disabled && { backgroundColor: colors.disabledBg, borderColor: colors.disabledBg },
        style,
      ]}>
      {loading ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <Text style={[type.button, { color: fg }]}>{loading ? 'Please wait…' : label}</Text>
    </Pressable>
  );
}

/* ---------- Input field ---------- */
export function Field({ label, error, help, secure, style, ...rest }: TextInputProps & { label: string; error?: string; help?: string; secure?: boolean }) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const editable = rest.editable !== false;
  return (
    <View style={{ gap: 6 }}>
      <T kind="caption" style={{ fontFamily: font.semibold }}>{label}</T>
      <View style={[s.field, rest.multiline && { height: undefined, minHeight: 88, alignItems: 'flex-start', paddingVertical: 12 }, focused && s.fieldFocus, !!error && s.fieldError, !editable && { backgroundColor: colors.disabledBg, borderColor: colors.disabledBg }]}>
        <TextInput
          {...rest}
          accessibilityLabel={label}
          secureTextEntry={secure && hidden}
          placeholderTextColor={colors.textSecondary}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          style={[type.body, { flex: 1, color: editable ? colors.text : colors.disabledText, paddingVertical: 0, outlineStyle: 'none' } as unknown as TextStyle, rest.multiline && { minHeight: 64, textAlignVertical: 'top' }, style]}
        />
        {secure && (
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'} onPress={() => setHidden(!hidden)} style={s.eye}>
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={20} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Icon name="error" size={16} color={colors.error} /><T kind="caption" color={colors.error} style={{ flex: 1 }}>{error}</T>
        </View>
      )}
      {!error && !!help && <T kind="caption" color={colors.textSecondary}>{help}</T>}
    </View>
  );
}

/* ---------- Select field: looks like an input, opens a bottom sheet of choices (time picker, class picker) ---------- */
export function SelectField({ label, value, options, onChange, error, icon = 'clock', sheetTitle, disabled }: {
  label: string; value: string; options: string[]; onChange: (v: string) => void; error?: string; icon?: IconName | null; sheetTitle?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T kind="caption" style={{ fontFamily: font.semibold }}>{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value || 'not chosen'}`} accessibilityHint="Opens a list to choose from" accessibilityState={{ disabled: !!disabled }}
        disabled={disabled} onPress={() => setOpen(true)}
        style={({ pressed }) => [s.field, !!error && s.fieldError, pressed && { backgroundColor: colors.primaryTint }, disabled && { backgroundColor: colors.disabledBg, borderColor: colors.disabledBg }]}>
        {icon && <Icon name={icon} size={20} color={disabled ? colors.disabledText : colors.textSecondary} />}
        <T kind="body" color={disabled ? colors.disabledText : value ? colors.text : colors.textSecondary} style={{ flex: 1, marginLeft: icon ? 10 : 0 }} numberOfLines={1}>{value || 'Choose…'}</T>
        <View style={{ width: 32, alignItems: 'center', transform: [{ rotate: '90deg' }] }}><Icon name="chevron" size={18} color={colors.textSecondary} /></View>
      </Pressable>
      {!!error && (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Icon name="error" size={16} color={colors.error} /><T kind="caption" color={colors.error} style={{ flex: 1 }}>{error}</T>
        </View>
      )}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={sheetTitle ?? label}>
        <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 4 }}>
          {options.map((o) => <Chip key={o} label={o} selected={o === value} onPress={() => { onChange(o); setOpen(false); }} />)}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}

/* ---------- Toggle row: label + help text + switch, whole row is the touch target ---------- */
export function ToggleRow({ label, help, value, onChange }: { label: string; help?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityHint={help} aria-checked={value} onPress={() => onChange(!value)}
      style={({ pressed }) => [{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderRadius: 8 }, pressed && { backgroundColor: '#EEF2F8' }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="title">{label}</T>
        {!!help && <T kind="caption" color={colors.textSecondary}>{help}</T>}
      </View>
      <T kind="overline" color={value ? colors.primary : colors.textSecondary}>{value ? 'ON' : 'OFF'}</T>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" importantForAccessibility="no" />
    </Pressable>
  );
}

/* ---------- Radio option: one choice in a question; after marking shows right / wrong with an icon, not colour alone ---------- */
export function RadioRow({ label, selected, onPress, mark, disabled }: { label: string; selected: boolean; onPress: () => void; mark?: 'right' | 'wrong'; disabled?: boolean }) {
  const border = mark === 'right' ? colors.success : mark === 'wrong' ? colors.error : selected ? colors.primary : colors.border;
  return (
    <Pressable accessibilityRole="radio" aria-checked={selected} accessibilityState={{ checked: selected, disabled: !!disabled }} disabled={disabled} onPress={onPress}
      accessibilityLabel={`${label}${mark === 'right' ? ', correct answer' : ''}${mark === 'wrong' ? ', your answer, not correct' : ''}`}
      style={({ pressed }) => [{ minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.control, borderWidth: selected || mark ? 2 : 1, borderColor: border,
        backgroundColor: mark === 'right' ? colors.successTint : mark === 'wrong' ? colors.errorTint : selected ? colors.primaryTint : colors.surface }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: border, alignItems: 'center', justifyContent: 'center' }}>
        {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: border }} />}
      </View>
      <T kind="body" style={{ flex: 1 }}>{label}</T>
      {mark === 'right' && <Icon name="checkCircle" size={20} color={colors.success} />}
      {mark === 'wrong' && <Icon name="error" size={20} color={colors.error} />}
    </Pressable>
  );
}

/* ---------- Card ---------- */
export function Card({ children, onPress, style, selected, accessibilityLabel }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; selected?: boolean; accessibilityLabel?: string }) {
  // A non-tappable card with a label is read as one item by screen readers (e.g. Calendar class entries).
  if (!onPress) return <View accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel} style={[s.card, selected && s.cardSelected, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}
      style={({ pressed }) => [s.card, selected && s.cardSelected, pressed && { backgroundColor: '#EEF2F8', borderColor: '#B8C6E0' }, style]}>
      {children}
    </Pressable>
  );
}

export function IconBox({ name, bg = colors.primaryTint, fg = colors.primary }: { name: IconName; bg?: string; fg?: string }) {
  return <View style={[s.ibox, { backgroundColor: bg }]}><Icon name={name} size={22} color={fg} /></View>;
}

/* ---------- Chip & Tag ---------- */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress}
      style={[s.chip, selected && { backgroundColor: colors.primaryTint, borderColor: colors.primary }]} hitSlop={8}>
      {selected && <Icon name="check" size={16} color={colors.primary} />}
      <Text style={[type.caption, { fontFamily: font.semibold, color: selected ? colors.primary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}
export function ChipRow({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {options.map((o) => <Chip key={o} label={o} selected={o === value} onPress={() => onChange(o)} />)}
    </ScrollView>
  );
}

type Tone = 'info' | 'success' | 'warning' | 'error' | 'neutral';
const toneMap: Record<Tone, [string, string, IconName]> = {
  info: [colors.primaryTint, colors.primary, 'info'],
  success: [colors.successTint, colors.success, 'check'],
  warning: [colors.warningTint, colors.warningText, 'warning'],
  error: [colors.errorTint, colors.error, 'error'],
  neutral: ['#F2F4F7', colors.textSecondary, 'edit'],
};
export function Tag({ tone, label }: { tone: Tone; label: string }) {
  const [bg, fg, ic] = toneMap[tone];
  return (
    <View style={[s.tag, { backgroundColor: bg }]}>
      <Icon name={ic} size={14} color={fg} /><Text style={[type.overline, { color: fg }]}>{label}</Text>
    </View>
  );
}

/* ---------- Banner ---------- */
export function Banner({ tone = 'warning', title, body, action }: { tone?: Tone; title: string; body?: string; action?: ReactNode }) {
  const [bg, fg, ic] = toneMap[tone];
  return (
    <View accessibilityRole="alert" style={[s.card, { backgroundColor: bg, borderColor: tone === 'warning' ? colors.warningBorder : bg, flexDirection: 'row', gap: 10 }]}>
      <Icon name={tone === 'warning' ? 'warning' : ic} size={22} color={fg} />
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="title" color={fg}>{title}</T>
        {!!body && <T kind="caption" color={fg}>{body}</T>}
        {action}
      </View>
    </View>
  );
}

/* ---------- Feedback: empty / error / loading ---------- */
export function EmptyState({ icon = 'inbox', title, body, actionLabel, onAction }: { icon?: IconName; title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}><Icon name={icon} size={28} color={colors.primary} /></View>
      <T kind="title" center>{title}</T>
      <T kind="caption" color={colors.textSecondary} center>{body}</T>
      {actionLabel && <Button kind="secondary" label={actionLabel} onPress={onAction} style={{ marginTop: 8 }} />}
    </View>
  );
}
export function ErrorState({ onRetry, title, body }: { onRetry: () => void; title?: string; body?: string }) {
  // No internet and server error look different, so the user knows whether to check their connection or just wait.
  const { offline } = useApp();
  const server = !offline;
  title ??= server ? 'Something went wrong on our side' : 'Can’t load this right now';
  body ??= server ? 'It’s not your connection. Try again in a minute. Nothing you entered was lost.' : 'Check your internet connection and try again. Nothing you entered was lost.';
  return (
    <View style={s.empty}>
      <View style={[s.emptyIcon, { backgroundColor: colors.errorTint }]}><Icon name={server ? 'warning' : 'wifiOff'} size={28} color={colors.error} /></View>
      <T kind="title" center>{title}</T>
      <T kind="caption" color={colors.textSecondary} center>{body}</T>
      <Button label="Try again" onPress={onRetry} style={{ marginTop: 8 }} />
    </View>
  );
}
export function Skeleton({ lines = 3, message = 'Loading…' }: { lines?: number; message?: string }) {
  const [pulse] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.5, duration: 600, useNativeDriver: true }),
    ]));
    a.start(); return () => a.stop();
  }, [pulse]);
  return (
    <View accessibilityLabel={message} accessibilityRole="progressbar" style={{ gap: space.m }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <ActivityIndicator color={colors.primary} /><T kind="caption" color={colors.textSecondary}>{message}</T>
      </View>
      {Array.from({ length: lines }).map((_, i) => (
        <Animated.View key={i} style={[s.card, { opacity: pulse, gap: 8 }]}>
          <View style={[s.bone, { width: '60%', height: 14 }]} /><View style={[s.bone, { width: '85%' }]} /><View style={[s.bone, { width: '40%' }]} />
        </Animated.View>
      ))}
    </View>
  );
}

/* ---------- Bottom sheet & dialog ---------- */
export function BottomSheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessibilityLabel="Close" style={s.scrim} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: space.l + insets.bottom }]}>
        <View style={s.grab} />
        <T kind="h2" style={{ marginBottom: space.m }}>{title}</T>
        {children}
      </View>
    </Modal>
  );
}
// cancelLabel: rename the dismiss button when "Cancel" would be ambiguous (e.g. "Keep class" in the Cancel class dialog).
export function Dialog({ visible, title, body, confirmLabel, onConfirm, onCancel, danger, children, confirmDisabled, cancelLabel = 'Cancel' }: {
  visible: boolean; title: string; body?: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void; danger?: boolean; children?: ReactNode; confirmDisabled?: boolean; cancelLabel?: string;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={[s.scrim, { justifyContent: 'center', padding: space.xl }]}>
        <View accessibilityRole="alert" style={s.dialog}>
          <T kind="h2">{title}</T>
          {!!body && <T kind="caption" color={colors.textSecondary}>{body}</T>}
          {children}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <Button kind="text" label={cancelLabel} onPress={onCancel} />
            <Button label={confirmLabel} onPress={onConfirm} disabled={confirmDisabled} style={danger && !confirmDisabled ? { backgroundColor: colors.error } : undefined} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ---------- Misc ---------- */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: space.s, marginTop: space.s }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T kind="title" style={{ flex: 1 }}>{title}</T>{action}</View>
      {children}
    </View>
  );
}
export function StickyBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.sticky, { paddingBottom: space.m + insets.bottom }]}>{children}</View>;
}
export function Row({ children, gap = 12, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  pressed: { backgroundColor: colors.primaryTint },
  topbar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: space.l, paddingRight: 4, backgroundColor: colors.background },
  iconBtn: { width: TOUCH, height: TOUCH, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 8, right: 6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.error, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontFamily: font.bold },
  btn: { minHeight: TOUCH, borderRadius: radius.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  field: { height: TOUCH, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4 },
  fieldFocus: { borderWidth: 2, borderColor: colors.primary },
  fieldError: { borderWidth: 2, borderColor: colors.error },
  eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider, borderRadius: radius.card, padding: space.l },
  cardSelected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  ibox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chip: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
  empty: { alignItems: 'center', gap: 6, padding: space.xl, borderWidth: 1, borderStyle: 'dashed', borderColor: '#D0D5DD', borderRadius: radius.card, marginTop: space.s },
  emptyIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  bone: { height: 12, borderRadius: 4, backgroundColor: '#EAECF0' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: space.l, paddingTop: space.s },
  grab: { width: 32, height: 4, borderRadius: 2, backgroundColor: '#C4C9D2', alignSelf: 'center', marginVertical: 8 },
  dialog: { backgroundColor: colors.surface, borderRadius: 16, padding: space.xl, gap: 8 },
  sticky: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.divider, paddingHorizontal: space.l, paddingTop: space.m, flexDirection: 'row', gap: 10 },
});

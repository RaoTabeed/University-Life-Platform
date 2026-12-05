import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Tabs as JSTabs } from 'expo-router/tabs';
import { Button, Card, Dialog, Row, Screen, T, TopBar } from './ui';
import { Icon, IconName } from './Icon';
import { makeTabBar } from './TabBar';
import { useApp } from '@/store/app';
import { useToast } from './Toast';
import { ROLE_LABEL } from '@/data/mock';
import { colors, space } from '@/theme';


// Tab layout for one role. Access is enforced by the guards in the root layout.
export function RoleTabs({ tabs }: { tabs: { name: string; title: string; icon: IconName }[] }) {
  const TabBar = makeTabBar(Object.fromEntries(tabs.map((t) => [t.name, t.icon])));
  return (
    <JSTabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
      {tabs.map((t) => <JSTabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />)}
    </JSTabs>
  );
}

// Status tag for an event, shared by the organiser, head and event screens.
export const EVENT_STATUS = {
  approved: { tone: 'success', label: 'Approved' },
  pending: { tone: 'warning', label: 'Waiting for approval' },
  draft: { tone: 'neutral', label: 'Draft' },
  rejected: { tone: 'error', label: 'Not approved' },
} as const;

// Profile and settings — shared by all roles.
export function ProfileScreen() {
  const { user, signOut, offline, setOffline, unread, serverDown, setServerDown, notifBlocked, setNotifBlocked, expireSession } = useApp();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  if (!user) return null;
  const initials = user.name.replace('Dr. ', '').split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <Screen>
      <TopBar title="Profile" unread={unread} />
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: space.xl }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <T kind="h1" color="#fff">{initials}</T>
        </View>
        <T kind="h2">{user.name}</T>
        <T kind="caption" color={colors.textSecondary}>{ROLE_LABEL[user.role]}{user.society ? ` · ${user.society}` : ''}{user.title ? ` · ${user.title}` : ''}</T>
        <T kind="caption" color={colors.textSecondary}>{user.email}{user.rollNo ? ` · ${user.rollNo}` : ''}</T>
      </Card>
      <Card onPress={() => router.push('/notification-settings')} accessibilityLabel="Notification preferences. Categories, daily summary and quiet hours">
        <Row>
          <Icon name="bell" color={colors.primary} />
          <View style={{ flex: 1 }}><T kind="title">Notification preferences</T><T kind="caption" color={colors.textSecondary}>Categories, daily summary and quiet hours</T></View>
          <Icon name="chevron" size={18} />
        </Row>
      </Card>
      <Card onPress={() => router.push('/help')} accessibilityLabel="Help and support. Questions, the first-time guide and contacts">
        <Row>
          <Icon name="info" color={colors.primary} />
          <View style={{ flex: 1 }}><T kind="title">Help and support</T><T kind="caption" color={colors.textSecondary}>Questions, the first-time guide and contacts</T></View>
          <Icon name="chevron" size={18} />
        </Row>
      </Card>
      {/* Developer options: app-wide situations that sample data can't produce (offline, server error, blocked notifications, expired session). */}
      <T kind="overline" color={colors.textSecondary} style={{ marginTop: space.s }}>DEVELOPER OPTIONS</T>
      <Card style={{ gap: space.s }}>
        <Row>
          <Icon name="wifiOff" color={colors.error} />
          <View style={{ flex: 1 }}><T kind="title">Simulate no internet</T><T kind="caption" color={colors.textSecondary}>Shows the error and retry states on every screen</T></View>
          <Switch value={offline} onValueChange={(v) => { setOffline(v); toast({ text: v ? 'Offline mode on — screens will show errors.' : 'Back online.', tone: 'info' }); }}
            trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" accessibilityLabel="Simulate no internet" />
        </Row>
        <Row>
          <Icon name="warning" color={colors.error} />
          <View style={{ flex: 1 }}><T kind="title">Simulate server error</T><T kind="caption" color={colors.textSecondary}>Loading and saving fail as if our server is down</T></View>
          <Switch value={serverDown} onValueChange={(v) => { setServerDown(v); toast({ text: v ? 'Server error mode on — loading and saving will fail.' : 'Server is back.', tone: 'info' }); }}
            trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" accessibilityLabel="Simulate server error" />
        </Row>
        <Row>
          <Icon name="bell" color={colors.error} />
          <View style={{ flex: 1 }}><T kind="title">Simulate blocked notifications</T><T kind="caption" color={colors.textSecondary}>As if notifications are turned off for this app in phone settings</T></View>
          <Switch value={notifBlocked} onValueChange={(v) => { setNotifBlocked(v); toast({ text: v ? 'Notifications blocked — see Notification preferences.' : 'Notifications allowed.', tone: 'info' }); }}
            trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" accessibilityLabel="Simulate notifications blocked" />
        </Row>
        <Button kind="text" label="End my session" icon="clock" onPress={() => { expireSession(); router.replace('/sign-in'); }} style={{ alignSelf: 'flex-start', marginLeft: -12 }}
          accessibilityHint="Signs you out as if your session expired" />
      </Card>
      <Button kind="secondary" label="Sign out" icon="logout" onPress={() => setConfirm(true)} full />
      <Dialog visible={confirm} title="Sign out?" body="You’ll need your email and password to sign in again." confirmLabel="Sign out"
        onCancel={() => setConfirm(false)} onConfirm={() => { setConfirm(false); signOut(); router.replace('/welcome'); }} />
    </Screen>
  );
}

// Recruitment application status, shown with an icon and words (never colour alone).
export const APP_STATUS = {
  pending: { tone: 'warning' as const, label: 'Pending review' },
  accepted: { tone: 'success' as const, label: 'Accepted' },
  declined: { tone: 'error' as const, label: 'Not selected' },
};

// Shared helpers for the Teacher portal
export const ITEM_META: Record<string, { icon: IconName; label: string; bg: string; fg: string }> = {
  assignment: { icon: 'assignment', label: 'Assignment', bg: colors.primaryTint, fg: colors.primary },
  quiz: { icon: 'quiz', label: 'Quiz', bg: '#F4EBFF', fg: '#6941C6' },
  material: { icon: 'material', label: 'Notes / material', bg: colors.secondaryTint, fg: colors.secondary },
  announcement: { icon: 'megaphone', label: 'Announcement', bg: colors.warningTint, fg: colors.warningText },
};

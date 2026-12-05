import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { colors, font } from '@/theme';
import { Icon, IconName } from './Icon';

// Bottom nav from the Figma component: active item = pill + bold label + heavier icon (never colour alone).
export function makeTabBar(icons: Record<string, IconName>) {
  return function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    return (
      <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10, paddingBottom: 10 + insets.bottom }}>
        {state.routes.map((route, i) => {
          const on = state.index === i;
          const label = (descriptors[route.key].options.title ?? route.name) as string;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}
              onPress={() => { if (!on) navigateToTab(route.key); }}
              style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 56 }}>
              <View style={{ width: 56, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primaryTint : 'transparent' }}>
                <Icon name={icons[route.name] ?? 'home'} size={22} color={on ? colors.primary : colors.textSecondary} strokeWidth={on ? 2.4 : 1.8} />
              </View>
              <Text style={{ fontSize: 12, lineHeight: 16, fontFamily: on ? font.bold : font.medium, color: on ? colors.primary : colors.textSecondary }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  };
}

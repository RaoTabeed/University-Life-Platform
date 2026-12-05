import React, { createContext, ReactNode, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, type } from '@/theme';
import { Icon } from './Icon';

type ToastMsg = { text: string; tone?: 'success' | 'error' | 'info'; action?: { label: string; onPress: () => void } };
const Ctx = createContext<(t: ToastMsg) => void>(() => {});
export const useToast = () => useContext(Ctx);

// Toast / snackbar from the Feedback component set: icon + message + optional Undo, auto-hides after 3.5 s.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const [op] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const show = useCallback((t: ToastMsg) => {
    if (timer.current) clearTimeout(timer.current);
    setMsg(t);
    Animated.timing(op, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setMsg(null)), 3500);
  }, [op]);
  const tone = msg?.tone ?? 'success';
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg && (
        <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 96 + insets.bottom, opacity: op }}>
          <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ backgroundColor: colors.dark, borderRadius: 10, minHeight: 56, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name={tone === 'error' ? 'error' : tone === 'info' ? 'info' : 'checkCircle'} size={20} color={tone === 'error' ? '#FDA29B' : tone === 'info' ? '#9DB8E8' : '#6CE9A6'} />
            <Text style={[type.body, { color: '#fff', flex: 1, paddingVertical: 12 }]}>{msg.text}</Text>
            {msg.action && (
              <Pressable accessibilityRole="button" onPress={() => { msg.action!.onPress(); setMsg(null); }} style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 6 }}>
                <Text style={{ color: '#9DB8E8', fontFamily: font.semibold, fontSize: 16 }}>{msg.action.label}</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      )}
    </Ctx.Provider>
  );
}

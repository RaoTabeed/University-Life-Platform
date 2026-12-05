// Design tokens — match the "Design System" page of the Figma design file.
export const colors = {
  primary: '#1E4FA0',
  primaryPressed: '#173E7E',
  primaryTint: '#E8EEF8',
  secondary: '#0F766E',
  secondaryTint: '#E6F4F2',
  background: '#F7F8FA',
  surface: '#FFFFFF',
  text: '#1A1D23',
  textSecondary: '#4B5563',
  border: '#7A8599',
  divider: '#E4E7EC',
  error: '#B42318',
  errorTint: '#FEF3F2',
  success: '#067647',
  successTint: '#ECFDF3',
  warningText: '#93370D',
  warningTint: '#FEF0C7',
  warningBorder: '#F5C26B',
  disabledBg: '#E5E7EB',
  disabledText: '#6B7280',
  scrim: 'rgba(16,24,40,0.45)',
  dark: '#1A1D23',
};

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

// Text styles: Heading 1, Heading 2, Title, Body, Caption, Button, Overline
export const type = {
  h1: { fontFamily: font.bold, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: font.semibold, fontSize: 20, lineHeight: 28 },
  title: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  caption: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  button: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24 },
  overline: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };
export const radius = { control: 10, card: 12, sheet: 20, pill: 16 };
export const TOUCH = 48; // minimum touch target (dp)

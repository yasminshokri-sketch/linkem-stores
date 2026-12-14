// Linkem Stores brand: black wordmark + blue apostrophe (#3093D1), on clean white.
export const colors = {
  brand: '#3093D1',
  brandDark: '#1F6FA3',
  brandTint: '#EAF4FB',
  ink: '#111111',
  text: '#1D1D1F',
  muted: '#6E6E73',
  faint: '#A1A1A6',
  line: '#E5E5EA',
  surface: '#F5F5F7',
  white: '#FFFFFF',
  sale: '#D7263D',
  success: '#1E9E5A',
  warning: '#B26A00',
};

export const radius = { sm: 8, md: 12, lg: 18, pill: 999 };
export const space = (n: number) => n * 4;

export const type = {
  h1: { fontSize: 28, fontWeight: '700' as const, color: colors.ink, letterSpacing: -0.4 },
  h2: { fontSize: 21, fontWeight: '700' as const, color: colors.ink, letterSpacing: -0.2 },
  h3: { fontSize: 17, fontWeight: '600' as const, color: colors.ink },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  small: { fontSize: 13, color: colors.muted },
  tiny: { fontSize: 11, color: colors.muted },
};

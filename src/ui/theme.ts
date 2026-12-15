import { Platform } from 'react-native';

/** The Pampered Paw brand: logo blue #0084ff, site blue #066fc5, white. */
export const C = {
  brand: '#066FC5',
  brandBright: '#0084FF',
  brandDark: '#04549A',
  brandSoft: '#E6F2FF',
  bg: '#F5F9FE',
  surface: '#FFFFFF',
  ink: '#142235',
  muted: '#56657A',
  line: '#DCE6F2',
  ok: '#2F7D4F',
  okSoft: '#E4F3EA',
  warn: '#9A6200',
  warnSoft: '#FDF3DC',
  bad: '#B3261E',
  badSoft: '#FBE5E3',
  white: '#FFFFFF',
};

export const F = {
  head: 'Fraunces_600SemiBold',
  body: 'WorkSans_400Regular',
  medium: 'WorkSans_500Medium',
  semibold: 'WorkSans_600SemiBold',
  bold: 'WorkSans_700Bold',
};

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, huge: 56 };
export const R = { sm: 8, md: 12, lg: 18, pill: 999 };
export const MAX_WIDTH = 1080;

export const shadow = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(20,34,53,.04), 0 6px 20px rgba(6,111,197,.06)' } as object,
  default: { shadowColor: '#0B2545', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
});

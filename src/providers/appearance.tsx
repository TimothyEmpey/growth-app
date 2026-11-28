import { createContext, use, useEffect, type ReactNode } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useJournal } from '@/data/journal-store';
import type { Appearance as AppearancePreference } from '@/domain/account';

export const darkColors = {
  bg: '#0a0a0b',
  surface: '#141415',
  elevated: '#222224',
  border: '#363638',
  text: '#f7f7f7',
  muted: '#aaaaaf',
  blue: '#f3f3f3',
  blueDark: '#f3f3f3',
  green: '#e6e6e6',
  gold: '#dcdcdc',
  purple: '#ceced2',
  red: '#eea4a3',
};
export const lightColors: typeof darkColors = {
  bg: '#f4f4f5',
  surface: '#ffffff',
  elevated: '#ebebed',
  border: '#dcdcde',
  text: '#242426',
  muted: '#67676c',
  blue: '#42658c',
  blueDark: '#42658c',
  green: '#59595e',
  gold: '#89672c',
  purple: '#75618f',
  red: '#af454a',
};
export const coffeeColors: typeof darkColors = {
  bg: '#f7f1e8',
  surface: '#fffaf3',
  elevated: '#eee2d3',
  border: '#d8c5b0',
  text: '#38271f',
  muted: '#746157',
  blue: '#8a4f2b',
  blueDark: '#6f3e22',
  green: '#4f7454',
  gold: '#8b641e',
  purple: '#76527e',
  red: '#a43f3f',
};
export const aquaColors: typeof darkColors = {
  bg: '#eef9f8',
  surface: '#fbffff',
  elevated: '#dcefed',
  border: '#bddbd8',
  text: '#14383a',
  muted: '#547174',
  blue: '#087780',
  blueDark: '#075f68',
  green: '#26715d',
  gold: '#88651d',
  purple: '#66549a',
  red: '#a43b4b',
};
export const forestColors: typeof darkColors = {
  bg: '#f1f5ee',
  surface: '#fbfdf9',
  elevated: '#e0e9dc',
  border: '#c4d2bd',
  text: '#203525',
  muted: '#5d705f',
  blue: '#326d45',
  blueDark: '#285838',
  green: '#3e7650',
  gold: '#82651d',
  purple: '#6f557f',
  red: '#a23e42',
};
export const skintyColors: typeof darkColors = {
  bg: '#fff0f7',
  surface: '#fffafd',
  elevated: '#f9dcea',
  border: '#eebbd2',
  text: '#4a1830',
  muted: '#86576e',
  blue: '#d82f87',
  blueDark: '#ad1d67',
  green: '#307a5e',
  gold: '#9b641c',
  purple: '#8d49a8',
  red: '#c73355',
};

const customColors: Partial<Record<AppearancePreference, typeof darkColors>> = {
  coffee: coffeeColors,
  aqua: aquaColors,
  forest: forestColors,
  skinty: skintyColors,
};

const Context = createContext({
  colors: darkColors,
  scheme: 'dark' as 'light' | 'dark',
  preference: 'dark' as AppearancePreference,
});
export function AppearanceProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const { journal } = useJournal();
  const preference = journal.preferences.appearance;
  const scheme =
    preference === 'system'
      ? system === 'dark'
        ? 'dark'
        : 'light'
      : preference === 'dark'
        ? 'dark'
        : 'light';
  useEffect(() => {
    if (process.env.EXPO_OS !== 'web')
      Appearance.setColorScheme(preference === 'system' ? 'unspecified' : scheme);
  }, [preference, scheme]);
  const colors = customColors[preference] ?? (scheme === 'dark' ? darkColors : lightColors);
  useEffect(() => {
    if (process.env.EXPO_OS === 'web') {
      document.documentElement.style.colorScheme = scheme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.bg);
      document.documentElement.style.setProperty('--growth-bg', colors.bg);
      document.documentElement.style.setProperty('--growth-surface', colors.surface);
      document.documentElement.style.setProperty('--growth-border', colors.border);
      document.documentElement.style.setProperty('--growth-accent', colors.blue);
    } else {
      void SystemUI.setBackgroundColorAsync(colors.bg);
    }
  }, [colors, scheme]);
  return <Context value={{ colors, scheme, preference }}>{children}</Context>;
}
export const useAppearance = () => use(Context);
export const useColors = () => useAppearance().colors;

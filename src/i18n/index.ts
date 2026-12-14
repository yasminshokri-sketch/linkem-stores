import { getLocales } from 'expo-localization';
import * as Updates from 'expo-updates';
import { I18nManager, Platform } from 'react-native';
import { config } from '../config';
import { useSettings } from '../store';
import { dictionaries, type Lang, type StringKey } from './strings';

export function deviceLang(): Lang {
  const code = getLocales()[0]?.languageCode ?? 'en';
  return code === 'ar' ? 'ar' : 'en';
}

export function currentLang(): Lang {
  return useSettings.getState().lang ?? deviceLang();
}

export function translate(lang: Lang, key: StringKey, vars?: Record<string, string | number>) {
  let s = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

export function useT() {
  const stored = useSettings((s) => s.lang);
  const lang = stored ?? deviceLang();
  const t = (key: StringKey, vars?: Record<string, string | number>) => translate(lang, key, vars);
  return { t, lang, isRTL: lang === 'ar' };
}

/** Apply RTL layout for Arabic. Layout direction only changes after a reload. */
export function syncLayoutDirection(lang: Lang): boolean {
  const wantRTL = lang === 'ar';
  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') document.documentElement.dir = wantRTL ? 'rtl' : 'ltr';
    return false;
  }
  I18nManager.allowRTL(true);
  if (I18nManager.isRTL !== wantRTL) {
    I18nManager.forceRTL(wantRTL);
    return true; // needs reload
  }
  return false;
}

export async function changeLanguage(lang: Lang) {
  useSettings.getState().setLang(lang);
  if (syncLayoutDirection(lang)) {
    try {
      await Updates.reloadAsync();
    } catch {
      // In development builds reloadAsync may be unavailable; the direction applies on next launch.
    }
  }
}

export function formatPrice(value: number, lang: Lang = currentLang()) {
  // Latin digits in Arabic too, as on Egyptian retail sites and receipts.
  const n = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return lang === 'ar' ? `${n} ${config.currencySymbol.ar}` : `${n} ${config.currencySymbol.en}`;
}

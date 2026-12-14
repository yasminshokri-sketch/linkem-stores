import type { Ionicons } from '@expo/vector-icons';
import type { StringKey } from './i18n/strings';

/**
 * Linkem services shown on Home. Copy lives in src/i18n/strings.ts
 * (svc* keys) so Linkem's marketing team can edit EN/AR text in one place.
 * `path` opens the matching page on linkemstores.com when Linkem publishes one.
 */
export const SERVICES: { key: string; icon: keyof typeof Ionicons.glyphMap; title: StringKey; body: StringKey; path?: string }[] = [
  { key: 'instalment', icon: 'card-outline', title: 'svcInstalment', body: 'svcInstalmentBody' },
  { key: 'tradein', icon: 'swap-horizontal-outline', title: 'svcTradeIn', body: 'svcTradeInBody' },
  { key: 'loyalty', icon: 'gift-outline', title: 'svcLoyalty', body: 'svcLoyaltyBody' },
  { key: 'insurance', icon: 'shield-checkmark-outline', title: 'svcInsurance', body: 'svcInsuranceBody' },
  { key: 'business', icon: 'briefcase-outline', title: 'svcBusiness', body: 'svcBusinessBody' },
];

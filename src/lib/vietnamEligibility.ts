import { countryNameToSlug } from '@/lib/countrySlug';

export type VietnamExemptionTier =
  | 'exempt-45'
  | 'exempt-30'
  | 'exempt-21'
  | 'exempt-14'
  | 'exempt-90'
  | 'evisa-required';

export interface VietnamEligibilityPolicy {
  tier: VietnamExemptionTier;
  evisaRequiredForShortStay: boolean;
  exemptDays: number;
  statusBadge: string;
  directAnswer: string;
  applyCtaLabel: string;
  recommendedQueryType: 'tourist-single' | 'tourist-multiple';
}

/** 45-day unilateral visa exemption (Resolution 128/NQ-CP & 2025–2026 updates). */
export const VIETNAM_EXEMPT_45_DAY_SLUGS = new Set([
  'belarus',
  'denmark',
  'finland',
  'france',
  'germany',
  'italy',
  'japan',
  'norway',
  'russia',
  'south-korea',
  'spain',
  'sweden',
  'united-kingdom',
]);

/** 30-day bilateral / ASEAN visa exemption. */
export const VIETNAM_EXEMPT_30_DAY_SLUGS = new Set([
  'cambodia',
  'indonesia',
  'kyrgyzstan',
  'laos',
  'malaysia',
  'singapore',
  'thailand',
]);

/** 21-day bilateral ASEAN exemption. */
export const VIETNAM_EXEMPT_21_DAY_SLUGS = new Set(['philippines']);

/** 14-day bilateral ASEAN exemption. */
export const VIETNAM_EXEMPT_14_DAY_SLUGS = new Set(['brunei', 'myanmar']);

/** 90-day bilateral exemption. */
export const VIETNAM_EXEMPT_90_DAY_SLUGS = new Set(['chile', 'panama']);

/** All nationalities with a short-stay Vietnam visa exemption. */
export const VIETNAM_VISA_EXEMPT_SLUGS = new Set([
  ...VIETNAM_EXEMPT_45_DAY_SLUGS,
  ...VIETNAM_EXEMPT_30_DAY_SLUGS,
  ...VIETNAM_EXEMPT_21_DAY_SLUGS,
  ...VIETNAM_EXEMPT_14_DAY_SLUGS,
  ...VIETNAM_EXEMPT_90_DAY_SLUGS,
]);

export function getVietnamEligibilityPolicy(
  slugOrCountryName: string,
  displayName?: string
): VietnamEligibilityPolicy {
  const slug = slugOrCountryName.includes(' ')
    ? countryNameToSlug(slugOrCountryName)
    : slugOrCountryName.toLowerCase();
  const countryLabel = displayName || slugOrCountryName;

  if (VIETNAM_EXEMPT_45_DAY_SLUGS.has(slug)) {
    return {
      tier: 'exempt-45',
      evisaRequiredForShortStay: false,
      exemptDays: 45,
      statusBadge: '45-Day Visa-Free · eVisa for 46–90 Days',
      directAnswer: `${countryLabel} passport holders can enter Vietnam visa-free for up to 45 days. Staying 46–90 days or planning multiple entries across Southeast Asia? Apply online for a 90-day Vietnam eVisa ($25 single / $50 multiple gov fee + $69.99 service fee).`,
      applyCtaLabel: `Apply for 90-Day eVisa (${countryLabel})`,
      recommendedQueryType: 'tourist-single',
    };
  }

  if (VIETNAM_EXEMPT_30_DAY_SLUGS.has(slug)) {
    return {
      tier: 'exempt-30',
      evisaRequiredForShortStay: false,
      exemptDays: 30,
      statusBadge: '30-Day Visa-Free · eVisa for 31–90 Days',
      directAnswer: `${countryLabel} passport holders qualify for a 30-day visa-free stay in Vietnam. If your trip lasts 31–90 days or requires flexible multiple entries, apply online for a 90-day Vietnam eVisa ($25 single / $50 multiple gov fee + $69.99 service fee).`,
      applyCtaLabel: `Apply for 90-Day eVisa (${countryLabel})`,
      recommendedQueryType: 'tourist-single',
    };
  }

  if (VIETNAM_EXEMPT_21_DAY_SLUGS.has(slug)) {
    return {
      tier: 'exempt-21',
      evisaRequiredForShortStay: false,
      exemptDays: 21,
      statusBadge: '21-Day Visa-Free · eVisa for 22–90 Days',
      directAnswer: `${countryLabel} passport holders can visit Vietnam visa-free for up to 21 days. For stays from 22 to 90 days or multiple entries, apply online for a 90-day Vietnam eVisa before departure.`,
      applyCtaLabel: `Apply for 90-Day eVisa (${countryLabel})`,
      recommendedQueryType: 'tourist-single',
    };
  }

  if (VIETNAM_EXEMPT_14_DAY_SLUGS.has(slug)) {
    return {
      tier: 'exempt-14',
      evisaRequiredForShortStay: false,
      exemptDays: 14,
      statusBadge: '14-Day Visa-Free · eVisa for 15–90 Days',
      directAnswer: `${countryLabel} passport holders receive a 14-day visa-free stay in Vietnam. Staying 15–90 days or re-entering Vietnam on a multi-country trip? Apply online for a 90-day Vietnam eVisa ($25 single / $50 multiple gov fee).`,
      applyCtaLabel: `Apply for 90-Day eVisa (${countryLabel})`,
      recommendedQueryType: 'tourist-single',
    };
  }

  if (VIETNAM_EXEMPT_90_DAY_SLUGS.has(slug)) {
    return {
      tier: 'exempt-90',
      evisaRequiredForShortStay: false,
      exemptDays: 90,
      statusBadge: '90-Day Visa-Free (Non-Remunerated)',
      directAnswer: `${countryLabel} passport holders qualify for up to 90 days visa-free entry to Vietnam for tourism and non-remunerated visits. Travelers needing a documented 90-day eVisa for business or multiple entries can still apply online.`,
      applyCtaLabel: `Apply for Vietnam eVisa (${countryLabel})`,
      recommendedQueryType: 'tourist-single',
    };
  }

  return {
    tier: 'evisa-required',
    evisaRequiredForShortStay: true,
    exemptDays: 0,
    statusBadge: 'eVisa Required (90-Day Online)',
    directAnswer: `Yes — ${countryLabel} passport holders need an approved Vietnam eVisa before boarding. Valid up to 90 days: Single Entry ($25 gov fee + $69.99 service) or Multiple Entry ($50 gov fee + $69.99 service). Groups of 2+ save $10–$30 per traveler automatically.`,
    applyCtaLabel: `Apply for ${countryLabel} Vietnam eVisa`,
    recommendedQueryType: 'tourist-single',
  };
}

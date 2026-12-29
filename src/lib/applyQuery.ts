import { countries } from '@/data/countries';
import countryCallingCodes from '@/data/countryCallingCodes.json';
import { countryNameToSlug } from '@/lib/countrySlug';
import { deriveApplyQueryFromVisaId } from '@/lib/vietnamVisa';
import type { VisaType } from '@/types/visa';

/**
 * Matches a `?type=` URL query value (e.g. `tourist-single`, `single-entry`,
 * `tourist-multiple`, `multiple-entry`, `business-single`, `business-multiple`,
 * `tourist`, `business`, or full DB id) against the live Vietnam VisaType catalog.
 */
export function matchVietnamVisaTypeFromQuery(
  visaTypes: Pick<VisaType, 'id' | 'name'>[],
  rawTypeParam: string | null | undefined
): Pick<VisaType, 'id' | 'name'> | undefined {
  if (!visaTypes.length) return undefined;
  const raw = (rawTypeParam || '').trim().toLowerCase();
  if (!raw) return undefined;

  const q = raw.replace(/_/g, '-');

  // 1. Exact ID, suffix, or canonical applyQuery match
  const exact = visaTypes.find(
    (v) =>
      v.id.toLowerCase() === q ||
      v.id.toLowerCase().endsWith(q) ||
      deriveApplyQueryFromVisaId(v.id).toLowerCase() === q
  );
  if (exact) return exact;

  // 2. Semantic Vietnam category + entry matching
  const isMultiple =
    q.includes('multiple') || q.includes('multi') || q === 'multiple-entry' || q === 'multi-entry';
  const isSingle = q.includes('single') || q === 'single-entry';
  const isBusiness =
    q.includes('business') || q.includes('conference') || q.includes('work') || q.includes('trade');
  const isTourist =
    q.includes('tourist') ||
    q.includes('holiday') ||
    q.includes('leisure') ||
    q.includes('family') ||
    q.includes('visit') ||
    q.includes('cruise');

  if (isTourist || isBusiness || isMultiple || isSingle) {
    // Prefer Tourist when only single-entry / multiple-entry is specified
    const wantCategory = isBusiness ? 'business' : 'tourist';
    const wantMultiple = isMultiple && !isSingle;

    const strictMatch = visaTypes.find((v) => {
      const name = v.name.toLowerCase();
      const hasCategory = name.includes(wantCategory);
      const hasMultiple = name.includes('multiple');
      return hasCategory && (wantMultiple ? hasMultiple : !hasMultiple);
    });
    if (strictMatch) return strictMatch;

    const relaxedMatch = visaTypes.find((v) => {
      const name = v.name.toLowerCase();
      if (isBusiness && !name.includes('business')) return false;
      if (isTourist && !name.includes('tourist')) return false;
      if (isMultiple && !name.includes('multiple')) return false;
      if (isSingle && name.includes('multiple')) return false;
      return true;
    });
    if (relaxedMatch) return relaxedMatch;
  }

  // 3. Tokenized substring match
  const tokens = q
    .replace(/[-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length > 0) {
    const tokenMatch = visaTypes.find((v) => {
      const name = v.name.toLowerCase();
      return tokens.every((token) => name.includes(token));
    });
    if (tokenMatch) return tokenMatch;
  }

  return visaTypes.find((v) => v.name.toLowerCase().includes(q) || v.id.toLowerCase().includes(q));
}

/**
 * Defaults `/apply` to 90-Day Single Entry Tourist eVisa so travelers immediately see
 * the live price box and processing speed selector without an extra dropdown click.
 */
export function getDefaultVietnamVisaType(
  visaTypes: Pick<VisaType, 'id' | 'name'>[]
): Pick<VisaType, 'id' | 'name'> | undefined {
  if (!visaTypes.length) return undefined;
  return (
    visaTypes.find((v) => v.id === 'vietnam-tourist-single-90-days') ||
    visaTypes.find((v) => {
      const name = v.name.toLowerCase();
      return name.includes('tourist') && !name.includes('multiple');
    }) ||
    visaTypes.find((v) => v.name.toLowerCase().includes('tourist')) ||
    visaTypes[0]
  );
}

export interface ResolvedNationalityPrefill {
  code: string;
  name: string;
  areaCodeValue: string | null;
}

/**
 * Resolves a `?nationality=` query param (ISO-2 code like `US`/`GB`/`IN` or country slug like
 * `united-states`/`united-kingdom`) into a validated country code, display name, and Step 1
 * areaCode dropdown value (e.g., `+44-United Kingdom`).
 */
export function resolveNationalityPrefill(
  rawParam: string | null | undefined
): ResolvedNationalityPrefill | null {
  const raw = (rawParam || '').trim();
  if (!raw) return null;

  const upper = raw.toUpperCase();
  const slugged = countryNameToSlug(raw);

  const matchedCountry =
    countries.find((c) => c.code.toUpperCase() === upper) ||
    countries.find((c) => countryNameToSlug(c.name) === slugged) ||
    countries.find((c) => c.name.toLowerCase() === raw.toLowerCase());

  if (!matchedCountry) return null;

  const callingEntry =
    countryCallingCodes.find(
      (entry) => entry.code.toUpperCase() === matchedCountry.code.toUpperCase()
    ) ||
    countryCallingCodes.find(
      (entry) => entry.name.toLowerCase() === matchedCountry.name.toLowerCase()
    );

  return {
    code: matchedCountry.code,
    name: matchedCountry.name,
    areaCodeValue: callingEntry ? `+${callingEntry.callingCode}-${callingEntry.name}` : null,
  };
}

/**
 * Strips spaces, hyphens, parentheses, dots, and optional duplicated leading country code
 * so browser autofill values like `(323) 286-4541`, `555-123-4567`, or `+44 7700 900077`
 * pass Step 1 validation cleanly instead of blocking checkout.
 */
export function normalizePhoneNumberDigits(rawPhone: string, callingCode?: string): string {
  const trimmed = (rawPhone || '').trim();
  if (!trimmed) return '';

  const dialDigits = (callingCode || '').replace(/\D/g, '');
  const hadPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D/g, '');

  if (
    hadPlus &&
    dialDigits &&
    digits.startsWith(dialDigits) &&
    digits.length > dialDigits.length + 5
  ) {
    digits = digits.slice(dialDigits.length);
  } else if (
    !hadPlus &&
    dialDigits &&
    digits.startsWith(`00${dialDigits}`) &&
    digits.length > dialDigits.length + 7
  ) {
    digits = digits.slice(dialDigits.length + 2);
  }

  return digits;
}

/**
 * Automatic tiered group discount on the service fee (2–7+ travelers):
 * 2: $10, 3: $15, 4: $17, 5: $18, 6: $19, 7+: $20 off per traveler.
 * Only the service fee is discounted (never government, urgency, or add-on fees).
 */
export const GROUP_DISCOUNT_MIN_TRAVELERS = 2;
export const GROUP_DISCOUNT_PER_TRAVELER = 10;
export const GROUP_DISCOUNT_MAX_PER_TRAVELER = 20;
export const GROUP_DISCOUNT_LABEL = `Group discount (${GROUP_DISCOUNT_MIN_TRAVELERS}+ travelers)`;

const TIERED_GROUP_DISCOUNT_BY_COUNT: Record<number, number> = {
  2: 10,
  3: 15,
  4: 17,
  5: 18,
  6: 19,
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function normalizeCount(count: number): number {
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

/** Per-traveler service fee discount for `count` travelers ($10–$20 for 2–7+, else 0). */
export function getGroupDiscountPerTraveler(count: number): number {
  const n = normalizeCount(count);
  if (n < GROUP_DISCOUNT_MIN_TRAVELERS) return 0;
  if (n >= 7) return GROUP_DISCOUNT_MAX_PER_TRAVELER;
  return TIERED_GROUP_DISCOUNT_BY_COUNT[n] ?? 0;
}

/** Per-traveler service fee after the group discount (never below 0). */
export function getDiscountedServiceFee(baseServiceFeePerTraveler: number, count: number): number {
  return Math.max(0, round2(baseServiceFeePerTraveler - getGroupDiscountPerTraveler(count)));
}

/** Total group discount for the whole order. */
export function getGroupDiscountTotal(count: number): number {
  const n = normalizeCount(count);
  return round2(getGroupDiscountPerTraveler(n) * n);
}

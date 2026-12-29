'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  VIETNAM_GOV_FEE_MULTIPLE,
  VIETNAM_GOV_FEE_SINGLE,
  VIETNAM_SERVICE_FEE_PER_PAX,
  VIETNAM_URGENCY_FEE_SUPER_URGENT,
  VIETNAM_URGENCY_FEE_URGENT,
} from '@/lib/vietnamPricing';
import {
  getDiscountedServiceFee,
  getGroupDiscountPerTraveler,
  getGroupDiscountTotal,
} from '@/lib/groupDiscount';
import type { UrgencyValue } from '@/lib/urgency';
import { trackConversionEvent } from '@/lib/conversionTracking';

interface CountryQuickEstimatorProps {
  countryName: string;
  countryCode?: string | null;
  isVisaExempt?: boolean;
  exemptDays?: number;
}

const VISA_OPTIONS = [
  {
    value: 'tourist-single',
    label: 'Tourist eVisa — 90-Day Single Entry ($25 gov)',
    govFee: VIETNAM_GOV_FEE_SINGLE,
  },
  {
    value: 'tourist-multiple',
    label: 'Tourist eVisa — 90-Day Multiple Entry ($50 gov)',
    govFee: VIETNAM_GOV_FEE_MULTIPLE,
  },
  {
    value: 'business-single',
    label: 'Business eVisa — 90-Day Single Entry ($25 gov)',
    govFee: VIETNAM_GOV_FEE_SINGLE,
  },
  {
    value: 'business-multiple',
    label: 'Business eVisa — 90-Day Multiple Entry ($50 gov)',
    govFee: VIETNAM_GOV_FEE_MULTIPLE,
  },
] as const;

const SPEED_OPTIONS: { value: UrgencyValue; label: string; sub: string; fee: number }[] = [
  { value: '', label: 'Normal', sub: '5 business days', fee: 0 },
  { value: 'urgent_48h', label: 'Urgent', sub: '3 days (+$110)', fee: VIETNAM_URGENCY_FEE_URGENT },
  {
    value: 'super_urgent_24h',
    label: 'Super Urgent',
    sub: '1 day (+$220)',
    fee: VIETNAM_URGENCY_FEE_SUPER_URGENT,
  },
];

export default function CountryQuickEstimator({
  countryName,
  countryCode,
  isVisaExempt = false,
  exemptDays = 0,
}: CountryQuickEstimatorProps) {
  const [visaType, setVisaType] =
    useState<(typeof VISA_OPTIONS)[number]['value']>('tourist-single');
  const [passengers, setPassengers] = useState(1);
  const [urgency, setUrgency] = useState<UrgencyValue>('');

  const selectedVisa = VISA_OPTIONS.find((v) => v.value === visaType) || VISA_OPTIONS[0];
  const selectedSpeed = SPEED_OPTIONS.find((s) => s.value === urgency) || SPEED_OPTIONS[0];

  const discountedService = getDiscountedServiceFee(VIETNAM_SERVICE_FEE_PER_PAX, passengers);
  const discountPerPax = getGroupDiscountPerTraveler(passengers);
  const totalSaved = getGroupDiscountTotal(passengers);

  const perTravelerTotal = selectedVisa.govFee + discountedService + selectedSpeed.fee;
  const orderTotal = Math.round(perTravelerTotal * passengers * 100) / 100;

  const query = new URLSearchParams({
    type: visaType,
    passengers: String(passengers),
    ...(urgency ? { urgency } : {}),
    ...(countryCode ? { nationality: countryCode } : {}),
  });
  const applyHref = `/apply?${query.toString()}`;

  return (
    <section
      aria-label={`Instant Vietnam eVisa fee estimator for ${countryName}`}
      className="mb-8 rounded-xl border-2 border-brand-primary/30 bg-white p-5 shadow-md sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-border/70 pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-primary">
            Instant 2026 Fee &amp; Group Savings Calculator
          </p>
          <h2 className="font-display mt-1 text-lg font-bold text-brand-ink sm:text-xl">
            {isVisaExempt && exemptDays > 0
              ? `Staying Over ${exemptDays} Days or Multiple Entry? Calculate Your 90-Day eVisa`
              : `Calculate & Start Your ${countryName} Vietnam eVisa`}
          </h2>
        </div>
        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          2+ Travelers Save $10–$30/pax
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor="country-est-vietnam-type"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-muted"
          >
            90-Day eVisa Type
          </label>
          <select
            id="country-est-vietnam-type"
            value={visaType}
            onChange={(e) => setVisaType(e.target.value as (typeof VISA_OPTIONS)[number]['value'])}
            className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-brand-ink focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/25"
          >
            {VISA_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-muted">
            Travelers (Up to 30)
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={passengers === count}
                onClick={() => setPassengers(count)}
                className={`min-h-[44px] flex-1 rounded-lg border text-sm font-bold tabular-nums transition ${
                  passengers === count
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : 'border-gray-300 bg-white text-brand-ink hover:border-brand-primary'
                }`}
              >
                {count}
              </button>
            ))}
            <button
              type="button"
              aria-label="Increase travelers"
              onClick={() => setPassengers((p) => Math.min(30, p + 1))}
              className="min-h-[44px] rounded-lg border border-gray-300 bg-brand-surface px-3 text-sm font-bold text-brand-ink hover:border-brand-primary"
            >
              {passengers > 4 ? `${passengers}+` : '+'}
            </button>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-muted">
            Processing Speed
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {SPEED_OPTIONS.map((opt) => {
              const active = urgency === opt.value;
              return (
                <button
                  key={opt.value || 'normal'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setUrgency(opt.value)}
                  className={`min-h-[44px] rounded-lg border px-1.5 py-1 text-center text-xs font-semibold transition ${
                    active
                      ? opt.value === 'super_urgent_24h'
                        ? 'border-brand-highlight bg-brand-highlight text-white'
                        : 'border-brand-primary bg-brand-primary text-white'
                      : 'border-gray-300 bg-white text-brand-ink hover:border-brand-primary'
                  }`}
                >
                  <span className="block leading-tight">{opt.label}</span>
                  <span className="block text-[10px] font-normal opacity-90">{opt.sub}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-brand-border bg-brand-surface-alt/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-extrabold text-brand-primary-dark tabular-nums">
              US${orderTotal.toFixed(2)}
            </span>
            <span className="text-xs text-brand-muted">
              total for {passengers} {passengers === 1 ? 'traveler' : 'travelers'} ($
              {selectedVisa.govFee} gov + ${discountedService.toFixed(2)} service
              {selectedSpeed.fee > 0 ? ` + $${selectedSpeed.fee} rush` : ''}/pax)
            </span>
          </div>
          <div className="mt-1 text-xs">
            {totalSaved > 0 ? (
              <span className="font-semibold text-emerald-800">
                ✓ Group discount applied: saving US${totalSaved.toFixed(2)} (−${discountPerPax}
                /traveler)
              </span>
            ) : (
              <span className="text-brand-muted">
                Applying as a couple, family, or group? Select 2+ travelers to unlock $10–$30/pax
                off automatically.
              </span>
            )}
          </div>
        </div>

        <Link
          href={applyHref}
          onClick={() =>
            trackConversionEvent('country_quick_estimator_apply', {
              visa_type: visaType,
              passenger_count: passengers,
              urgency: urgency || 'normal',
            })
          }
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-primary-dark"
        >
          Continue to Application →
        </Link>
      </div>

      <p className="mt-2.5 text-[11px] leading-4 text-brand-muted">
        Private assisted filing with specialist pre-review and service-fee refund guarantee for
        eligible refusals. Official self-filing is also available directly at{' '}
        <a
          href="https://evisa.gov.vn"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-brand-primary"
        >
          evisa.gov.vn
        </a>{' '}
        ($25 single / $50 multiple entry).
      </p>
    </section>
  );
}

'use client';

import { useId, useRef } from 'react';
import {
  GROUP_DISCOUNT_MAX_PER_TRAVELER,
  getDiscountedServiceFee,
  getGroupDiscountPerTraveler,
} from '@/lib/groupDiscount';

export interface PassengerCountSelectorProps {
  value: number;
  onChange: (nextCount: number) => void;
  baseServiceFeeUsd?: number;
  min?: number;
  max?: number;
  activeClassName?: string;
  accentTextClassName?: string;
  focusOutlineClassName?: string;
}

const QUICK_TIERS = [1, 2, 3, 4, 5, 6] as const;
const RATE_TABLE_TIERS: ReadonlyArray<{ count: number; max?: number; label: string }> = [
  { count: 2, label: '2 pax' },
  { count: 3, label: '3 pax' },
  { count: 4, label: '4 pax' },
  { count: 5, label: '5 pax' },
  { count: 6, label: '6 pax' },
  { count: 7, label: '7 pax' },
  { count: 8, max: 9, label: '8–9 pax' },
  { count: 10, max: 11, label: '10–11 pax' },
  { count: 12, max: 13, label: '12–13 pax' },
  { count: 14, max: 15, label: '14–15 pax' },
  { count: 16, max: 17, label: '16–17 pax' },
  { count: 18, max: 19, label: '18–19 pax' },
  { count: 20, max: 21, label: '20–21 pax' },
  { count: 22, max: 23, label: '22–23 pax' },
  { count: 24, max: 25, label: '24–25 pax' },
  { count: 26, label: '26+ pax' },
];

export default function PassengerCountSelector({
  value,
  onChange,
  baseServiceFeeUsd = 69.99,
  min = 1,
  max = 30,
  activeClassName = 'border-[#0A284B] bg-[#0A284B] text-white',
  accentTextClassName = 'text-[#0A284B]',
  focusOutlineClassName = 'focus-visible:outline-[#0A284B]',
}: PassengerCountSelectorProps) {
  const hintId = useId();
  const incButtonRef = useRef<HTMLButtonElement>(null);

  const count = Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : min;
  const discountPerPax = getGroupDiscountPerTraveler(count);
  const effectivePerPax = getDiscountedServiceFee(baseServiceFeeUsd, count);
  const subtotal = (effectivePerPax * count).toFixed(2);
  const totalSaved = (discountPerPax * count).toFixed(2);
  const progressPct = Math.min(
    100,
    Math.round((discountPerPax / GROUP_DISCOUNT_MAX_PER_TRAVELER) * 100)
  );

  const atMin = count <= min;
  const atMax = count >= max;
  const nextCount = Math.min(max, count + 1);
  const nextDiscount = getGroupDiscountPerTraveler(nextCount);
  const nextEffective = getDiscountedServiceFee(baseServiceFeeUsd, nextCount);

  return (
    <fieldset className="mb-4 border-0 p-0 m-0">
      <legend className="mb-1.5 block text-sm font-medium text-gray-700">
        Number of Passengers <span aria-hidden="true">*</span>
      </legend>

      <div className="space-y-3 rounded-lg border border-gray-200 bg-slate-50/70 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id={hintId} className="text-xs text-slate-600">
            Automatic group savings applied for 2 to 10+ travelers
          </p>

          <div
            className="inline-flex items-center rounded-md border border-gray-300 bg-white shadow-xs"
            role="group"
            aria-label="Adjust passenger count"
          >
            <button
              type="button"
              aria-label="Decrease passengers"
              aria-disabled={atMin}
              onClick={() => {
                if (!atMin) onChange(count - 1);
              }}
              className={`min-h-12 min-w-12 rounded-l-md px-3 text-base font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${focusOutlineClassName} ${
                atMin ? 'cursor-not-allowed opacity-40' : ''
              }`}
            >
              &minus;
            </button>
            <output
              aria-live="off"
              className="min-w-[3.75rem] px-2 text-center text-sm font-bold tabular-nums text-slate-900"
            >
              {count} pax
            </output>
            <button
              ref={incButtonRef}
              type="button"
              aria-label="Increase passengers"
              aria-disabled={atMax}
              onClick={() => {
                if (!atMax) onChange(count + 1);
              }}
              className={`min-h-12 min-w-12 rounded-r-md px-3 text-base font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${focusOutlineClassName} ${
                atMax ? 'cursor-not-allowed opacity-40' : ''
              }`}
            >
              +
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-describedby={hintId}>
          {QUICK_TIERS.map((tier) => {
            const isSixPlus = tier === 6;
            const isSelected = isSixPlus ? count >= 6 : count === tier;
            const tierDiscount =
              isSixPlus && count >= 6 ? discountPerPax : getGroupDiscountPerTraveler(tier);
            const mainLabel = isSixPlus ? (count >= 6 ? String(count) : '6+') : String(tier);
            const subLabel =
              tier === 1
                ? 'Standard'
                : isSixPlus && count < 6
                  ? '-$19 to -$30'
                  : `-$${tierDiscount}/pax`;

            return (
              <button
                key={tier}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  if (isSixPlus && count >= 6) {
                    incButtonRef.current?.focus();
                    return;
                  }
                  onChange(tier);
                }}
                className={`min-h-12 rounded-md border px-2 py-2 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${focusOutlineClassName} ${
                  isSelected
                    ? activeClassName
                    : 'border-gray-300 bg-white text-slate-900 hover:border-slate-400'
                }`}
              >
                <span className="block text-sm font-bold tabular-nums leading-tight">
                  {mainLabel}
                </span>
                <span
                  className={`mt-0.5 block text-xs leading-tight ${
                    isSelected
                      ? 'text-white/90'
                      : tier === 1
                        ? 'text-slate-500'
                        : 'font-semibold text-emerald-700'
                  }`}
                >
                  {subLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div
          aria-live="polite"
          className="space-y-2 rounded-md border border-gray-200 bg-white px-3.5 py-2.5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-xs font-medium text-slate-600">Service fee:</span>
              {discountPerPax > 0 && (
                <span className="text-xs tabular-nums text-slate-400 line-through">
                  ${baseServiceFeeUsd.toFixed(2)}
                </span>
              )}
              <span className="text-sm font-bold tabular-nums text-slate-900">
                ${effectivePerPax.toFixed(2)} / pax
              </span>
              {discountPerPax > 0 && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-800">
                  Save ${totalSaved}
                </span>
              )}
            </div>
            <span className="text-xs text-slate-600">
              Service subtotal:{' '}
              <strong className="text-sm tabular-nums text-slate-900">${subtotal}</strong>
            </span>
          </div>

          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {count === 1 ? (
              <p className="text-xs text-slate-600">
                Traveling with a partner or family? Add 1 traveler for{' '}
                <strong className="text-slate-900">${nextEffective.toFixed(2)}/pax</strong>{' '}
                (&minus;$10 each).
              </p>
            ) : count < 10 ? (
              <p className="text-xs text-slate-600">
                Tier <strong className="text-slate-900">&minus;${discountPerPax}/pax</strong> active
                &middot; Add 1 more for{' '}
                <strong className="text-emerald-700">
                  &minus;${nextDiscount}/pax (${nextEffective.toFixed(2)})
                </strong>
              </p>
            ) : (
              <p className="text-xs font-semibold text-emerald-700">
                Maximum group rate unlocked: ${GROUP_DISCOUNT_MAX_PER_TRAVELER}/pax off ($
                {effectivePerPax.toFixed(2)}/pax service fee).
              </p>
            )}

            {count < 10 && (
              <button
                type="button"
                onClick={() => onChange(nextCount)}
                className={`min-h-12 sm:min-h-0 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold transition hover:border-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${accentTextClassName} ${focusOutlineClassName}`}
              >
                + Add 1 (&minus;${nextDiscount}/pax)
              </button>
            )}
          </div>
        </div>

        <details className="group">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between py-1 text-xs font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${accentTextClassName} ${focusOutlineClassName} [&::-webkit-details-marker]:hidden`}
          >
            <span>View all group rates (2&ndash;10+ travelers)</span>
            <svg
              className="h-4 w-4 transition-transform group-open:rotate-180"
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </summary>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {RATE_TABLE_TIERS.map((tier) => {
              const tierDiscount = getGroupDiscountPerTraveler(tier.count);
              const tierPrice = getDiscountedServiceFee(baseServiceFeeUsd, tier.count);
              const isCurrent =
                tier.count === 26
                  ? count >= 26
                  : tier.max
                    ? count >= tier.count && count <= tier.max
                    : count === tier.count;
              return (
                <button
                  key={tier.count}
                  type="button"
                  onClick={() => onChange(tier.count)}
                  className={`rounded border px-2 py-1.5 text-left text-xs transition hover:border-slate-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${focusOutlineClassName} ${
                    isCurrent
                      ? 'border-slate-900 bg-white font-semibold'
                      : 'border-gray-200 bg-white/80'
                  }`}
                >
                  <span className="block tabular-nums text-slate-900">
                    {tier.label}
                  </span>
                  <span className="block tabular-nums text-emerald-700">
                    &minus;${tierDiscount} &middot; ${tierPrice.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        </details>
      </div>
    </fieldset>
  );
}

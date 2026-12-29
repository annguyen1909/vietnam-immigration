'use client';

import { useState } from 'react';
import Link from 'next/link';
import { countries } from '@/data/countries';
import { countryNameToSlug } from '@/lib/countrySlug';
import { getVietnamEligibilityPolicy } from '@/lib/vietnamEligibility';
import { trackConversionEvent } from '@/lib/conversionTracking';

export default function HomeQuickEligibilityBar() {
  const [selectedCode, setSelectedCode] = useState('');

  const selectedCountry = selectedCode ? countries.find((c) => c.code === selectedCode) : null;
  const slug = selectedCountry ? countryNameToSlug(selectedCountry.name) : '';
  const policy = selectedCountry ? getVietnamEligibilityPolicy(slug, selectedCountry.name) : null;

  return (
    <section
      aria-label="Instant Vietnam eVisa passport eligibility check"
      className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6"
    >
      <div className="rounded-2xl border-2 border-brand-border bg-white p-5 shadow-md sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label
              htmlFor="home-vietnam-nationality"
              className="block text-xs font-bold uppercase tracking-[0.14em] text-brand-primary"
            >
              Instant Passport Eligibility Check (2026 Vietnam Rules)
            </label>
            <p className="mt-1 text-sm text-brand-muted">
              Check whether your passport gets a 45-day, 30-day, or 14-day visa exemption or
              requires a 90-day Vietnam eVisa before flying:
            </p>
            <select
              id="home-vietnam-nationality"
              name="nationality"
              value={selectedCode}
              onChange={(e) => {
                const code = e.target.value;
                setSelectedCode(code);
                if (code) {
                  trackConversionEvent('home_eligibility_check', { country_code: code });
                }
              }}
              className="mt-2.5 min-h-[48px] w-full rounded-lg border-2 border-brand-border bg-brand-surface px-4 py-2.5 text-base font-medium text-brand-ink focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            >
              <option value="">Choose your passport country...</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {!selectedCountry && (
            <Link
              href="/check-requirement"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-primary-dark"
            >
              Browse All 250+ Countries →
            </Link>
          )}
        </div>

        {selectedCountry && policy && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-xl border border-brand-border bg-brand-surface-alt/60 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-bold text-brand-ink">
                {selectedCountry.name} Passport Holders
              </p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  policy.evisaRequiredForShortStay
                    ? 'bg-brand-highlight text-white'
                    : 'bg-brand-primary text-white'
                }`}
              >
                {policy.statusBadge}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-brand-ink/90">{policy.directAnswer}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                href={`/apply?type=${policy.recommendedQueryType}&nationality=${encodeURIComponent(selectedCountry.code)}`}
                onClick={() =>
                  trackConversionEvent('cta_apply_click', {
                    source: 'home_eligibility_bar',
                    country_code: selectedCountry.code,
                  })
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-primary-dark"
              >
                {policy.applyCtaLabel} →
              </Link>
              <Link
                href={`/check-requirement/${slug}`}
                onClick={() =>
                  trackConversionEvent('cta_check_requirement_click', {
                    source: 'home_eligibility_bar',
                    country_code: selectedCountry.code,
                  })
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border-2 border-brand-primary bg-white px-4 py-2 text-sm font-semibold text-brand-primary transition hover:bg-brand-surface-alt"
              >
                Read {selectedCountry.name} Rules &amp; Fees
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

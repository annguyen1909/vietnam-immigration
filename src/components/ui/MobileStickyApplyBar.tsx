'use client';

import Link from 'next/link';
import { trackConversionEvent } from '@/lib/conversionTracking';

interface MobileStickyApplyBarProps {
  href: string;
  label?: string;
  sublabel?: string;
}

/**
 * Compact mobile-only bottom action bar (< 12% viewport height) with safe-area padding
 * so mobile visitors on country, troubleshooting, FAQ, and blog guides can start `/apply`
 * in one tap without scrolling back to the top.
 */
export default function MobileStickyApplyBar({
  href,
  label = 'Apply Now →',
  sublabel = '90-Day Vietnam eVisa · Guided Filing',
}: MobileStickyApplyBarProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 border-t border-brand-border bg-white/95 px-3 py-2 shadow-[0_-4px_16px_rgba(8,66,57,0.1)] backdrop-blur lg:hidden"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <div className="min-w-0 pr-1">
          <p className="truncate text-xs font-semibold text-brand-ink">{sublabel}</p>
          <p className="truncate text-[11px] text-brand-muted">
            Groups of 2+ save $10–$30/pax automatically
          </p>
        </div>
        <Link
          href={href}
          onClick={() =>
            trackConversionEvent('cta_apply_click', { source: 'mobile_sticky_apply_bar' })
          }
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-primary-dark"
        >
          {label}
        </Link>
      </div>
    </div>
  );
}

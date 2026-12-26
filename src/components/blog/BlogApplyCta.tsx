import Link from 'next/link';

type BlogApplyCtaProps = {
  className?: string;
  compact?: boolean;
};

/** Keeps blog readers on the site apply funnel instead of scattering to FAQ/blog links. */
export default function BlogApplyCta({ className = '', compact = false }: BlogApplyCtaProps) {
  if (compact) {
    return (
      <div
        className={`flex flex-col gap-3 rounded-lg border-2 border-brand-primary bg-brand-surface-alt px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
      >
        <p className="text-sm font-medium text-brand-ink">
          Skip portal errors — manual passport &amp; photo pre-check, group discounts (up to 30),
          and 1-day/3-day rush options.
        </p>
        <Link
          href="/apply"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
        >
          Start Guided Application →
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border-2 border-brand-primary bg-gradient-to-br from-brand-surface-alt to-white p-6 shadow-md ${className}`}
    >
      <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
        Guided Vietnam eVisa Assistance · 2026
      </p>
      <h2 className="mt-1 font-display text-xl font-bold text-brand-ink">
        Apply Without Photo Rejections or Portal Errors
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-700">
        Submit 1 to 30 travelers in a single checkout with manual passport MRZ &amp; photo
        verification, automatic <strong>$10–$30/person group discounts</strong>, optional{' '}
        <strong>Urgent (3-day) &amp; Super Urgent (1-day)</strong> handling, and 24/7 WhatsApp
        support.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          href="/apply"
          className="inline-flex items-center justify-center rounded-lg bg-brand-primary px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-md transition hover:opacity-95"
        >
          Start Guided Application →
        </Link>
        <Link
          href="/fees"
          className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-brand-ink transition hover:bg-gray-50"
        >
          Compare Exact Fees ($25/$50 + Service)
        </Link>
        <Link
          href="/check-requirement"
          className="inline-flex items-center justify-center text-sm font-semibold text-brand-primary underline-offset-2 hover:underline"
        >
          Check nationality →
        </Link>
      </div>
    </div>
  );
}

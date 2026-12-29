'use client';

import { useMemo, useState } from 'react';
import { countries } from '@/data/countries';
import CountryListItem from '@/components/ui/CountryListItem';

type CountryListAllProps = {
  countryList?: typeof countries;
  heading?: string;
  searchable?: boolean;
};

export default function CountryListAll({
  countryList = countries,
  heading,
  searchable = false,
}: CountryListAllProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countryList;
    return countryList.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q
    );
  }, [countryList, query]);

  const grouped = useMemo(() => {
    return filtered.reduce(
      (acc, country) => {
        const letter = country.name[0].toUpperCase();
        if (!acc[letter]) acc[letter] = [];
        acc[letter].push(country);
        return acc;
      },
      {} as Record<string, typeof countries>
    );
  }, [filtered]);

  const letters = useMemo(() => Object.keys(grouped).sort(), [grouped]);

  return (
    <div className="mx-auto w-full max-w-6xl py-4">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-display text-2xl font-bold text-brand-ink">
          {heading || `${countryList.length} Nationalities`}
        </h3>
        {searchable && (
          <search className="w-full sm:w-80">
            <label htmlFor="country-directory-filter" className="sr-only">
              Filter countries by name or code
            </label>
            <input
              id="country-directory-filter"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter country (e.g. United States, India, UK)..."
              className="min-h-[44px] w-full rounded-lg border-2 border-brand-border bg-brand-surface px-3.5 py-2 text-base text-brand-ink placeholder:text-brand-muted focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/25"
            />
          </search>
        )}
      </div>

      {letters.length === 0 ? (
        <p className="rounded-lg border border-brand-border bg-brand-surface p-6 text-center text-sm text-brand-muted">
          No nationalities matched &ldquo;{query}&rdquo;. Try another spelling.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {letters.map((letter) => (
            <div key={letter} className="min-w-0">
              <h4 className="mb-3 border-b-2 border-brand-accent pb-1 text-lg font-bold text-brand-primary">
                {letter}
              </h4>
              <ul className="flex flex-col gap-2">
                {grouped[letter].map((country) => (
                  <li key={`${country.code}-${country.name}`}>
                    <CountryListItem country={country} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

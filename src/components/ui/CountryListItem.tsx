import Image from 'next/image';
import Link from 'next/link';
import { countryNameToSlug } from '@/lib/countrySlug';

type CountryListItemProps = {
  country: { name: string; code: string };
};

const baseClassName =
  'flex min-h-[44px] items-center gap-3 rounded-lg border border-brand-border/70 bg-white px-3 py-2 shadow-sm transition hover:border-brand-primary hover:shadow-md';

export default function CountryListItem({ country }: CountryListItemProps) {
  const slug = countryNameToSlug(country.name);
  const flagCode = country.code.toLowerCase();

  return (
    <Link href={`/check-requirement/${slug}`} className={`${baseClassName} group cursor-pointer`}>
      <Image
        src={`https://flagcdn.com/w40/${flagCode}.png`}
        alt={`${country.name} flag`}
        width={28}
        height={20}
        className="shrink-0 rounded shadow-xs transition-transform group-hover:scale-105"
      />
      <span className="text-sm font-medium text-brand-ink transition-colors group-hover:text-brand-primary">
        {country.name}
      </span>
    </Link>
  );
}

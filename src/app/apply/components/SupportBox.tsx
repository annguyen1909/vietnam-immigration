import { ShieldCheckIcon, ChatBubbleLeftRightIcon, CheckIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa';

const US_PHONE = '+1 323 286 4541';
// const UK_PHONE = '+44 5555 000000'; // Hidden but not deleted
import { VIETNAM_PROCESSING_TIME } from '@/lib/vietnamPricing';

import { SUPPORT_EMAIL, TRUST_ENTITY } from '@/components/seo/constants';

const EMAIL = SUPPORT_EMAIL;

export default function SupportBox() {
  return (
    <div className="space-y-6 mt-8">
      {/* Experts Available 24/7 */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <h3 className="font-bold text-lg text-gray-900 mb-3 flex items-center">
          <ChatBubbleLeftRightIcon className="h-6 w-6 mr-2 text-brand-primary" />
          EXPERTS AVAILABLE 24/7
        </h3>
        <div className="space-y-2 text-gray-700">
          <p>
            <strong>Email:</strong>{' '}
            <a href={`mailto:${EMAIL}`} className="text-brand-primary hover:underline">
              {EMAIL}
            </a>
          </p>
          <div className="flex items-center gap-2 text-gray-800">
            <span className="font-medium">United States</span>
            <span className="ml-auto font-semibold tracking-wide">{US_PHONE}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-gray-800">
            <FaWhatsapp className="h-5 w-5 flex-shrink-0 text-[#25D366]" aria-hidden="true" />
            <span className="font-medium">WhatsApp</span>
            <a
              href={TRUST_ENTITY.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto font-semibold tracking-wide hover:underline"
            >
              {TRUST_ENTITY.whatsappDisplay}
            </a>
          </div>
          {/* UK phone number hidden but not deleted */}
          {/* <div className="flex items-center gap-2 text-gray-800">
            <span className="font-medium">United Kingdom</span>
            <span className="ml-auto font-semibold tracking-wide">{UK_PHONE}</span>
          </div> */}
          <Link
            href="/worldwide-phone"
            className="text-brand-primary underline font-medium text-sm pt-1 block text-center w-full"
          >
            Worldwide phone support
          </Link>
        </div>
      </div>

      {/* Apply with confidence */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <h3 className="font-bold text-lg text-gray-900 mb-3 flex items-center">
          <ShieldCheckIcon className="h-6 w-6 mr-2 text-green-600" />
          APPLY WITH CONFIDENCE
        </h3>
        <ul className="space-y-2 text-gray-700 text-sm">
          <li className="flex items-start">
            <CheckIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Manual review of your form, passport scan &amp; portrait photo before filing
            </span>
          </li>
          <li className="flex items-start">
            <CheckIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Safe online payment—no hidden fees</span>
          </li>
          <li className="flex items-start">
            <CheckIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Most visas approved within {VIETNAM_PROCESSING_TIME}</span>
          </li>
          <li className="flex items-start">
            <CheckIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Optional Urgent (3 days) / Super Urgent (1 day) processing at apply—fees shown before
              you pay
            </span>
          </li>
          <li className="flex items-start">
            <CheckIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Transparent pricing, no surprises</span>
          </li>
          <li className="flex items-start font-semibold text-gray-900">
            <CheckIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Service fee refund for eligible refusals</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

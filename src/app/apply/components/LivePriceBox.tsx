'use client';

import { useState, useEffect } from 'react';
import { VisaType } from '@/types/visa';
import { getUrgencyFeePerPax, getUrgencyLabel } from '@/lib/urgency';
import type { UrgencyValue } from '@/types/index';
import { DEFAULT_SERVICE_FEE } from '@/lib/serviceFee';
import {
  GROUP_DISCOUNT_LABEL,
  getDiscountedServiceFee,
  getGroupDiscountPerTraveler,
} from '@/lib/groupDiscount';

interface AddOn {
  addOnId: string;
  addOnName: string;
  type: string;
  pricePerPax: number;
}

interface LivePriceBoxProps {
  selectedVisa: VisaType | null;
  passengerCount: number;
  urgency?: UrgencyValue;
  applicationId?: string;
  destinationId?: string;
  passengers?: Array<{
    addOns?: AddOn[];
  }>;
}

export default function LivePriceBox({
  selectedVisa,
  passengerCount,
  urgency = '',
  applicationId,
  destinationId = 'vietnam',
  passengers = [],
}: LivePriceBoxProps) {
  const [serviceFee, setServiceFee] = useState<number>(DEFAULT_SERVICE_FEE);
  const [isLoadingServiceFee, setIsLoadingServiceFee] = useState(false);
  const [urgencyFeePerPax, setUrgencyFeePerPax] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Fetch service fee when visa type changes
  useEffect(() => {
    if (!selectedVisa?.id) {
      setServiceFee(DEFAULT_SERVICE_FEE);
      return;
    }

    const fetchServiceFee = async () => {
      setIsLoadingServiceFee(true);
      try {
        const response = await fetch(
          `/api/service-fee?destinationId=${destinationId}&visaTypeId=${selectedVisa.id}`
        );
        if (response.ok) {
          const data = await response.json();
          setServiceFee(data.serviceFee);
        } else {
          setServiceFee(DEFAULT_SERVICE_FEE);
        }
      } catch (error) {
        console.error('Error fetching service fee:', error);
        setServiceFee(DEFAULT_SERVICE_FEE);
      } finally {
        setIsLoadingServiceFee(false);
      }
    };

    fetchServiceFee();
  }, [selectedVisa?.id, destinationId]);

  useEffect(() => {
    if (!urgency) {
      setUrgencyFeePerPax(0);
      return;
    }
    getUrgencyFeePerPax(urgency).then(setUrgencyFeePerPax);
  }, [urgency]);

  const governmentFee = selectedVisa?.fees || 0;
  const promoDiscount = 0; // For future use

  const totalGovernmentFee = governmentFee * passengerCount;
  const totalServiceFee = serviceFee * passengerCount;
  const groupDiscountPerPax =
    Math.round((serviceFee - getDiscountedServiceFee(serviceFee, passengerCount)) * 100) / 100;
  const totalGroupDiscount = groupDiscountPerPax * passengerCount;
  const totalUrgencyFee = urgencyFeePerPax * passengerCount;

  // Calculate add-ons total
  const addOnsTotal = passengers.reduce((sum, passenger) => {
    if (passenger.addOns && passenger.addOns.length > 0) {
      return sum + passenger.addOns.reduce((paxSum, addOn) => paxSum + addOn.pricePerPax, 0);
    }
    return sum;
  }, 0);

  // Group add-ons by name for display
  const addOnsByType = passengers.reduce(
    (acc, passenger) => {
      if (passenger.addOns && passenger.addOns.length > 0) {
        passenger.addOns.forEach((addOn) => {
          if (!acc[addOn.addOnName]) {
            acc[addOn.addOnName] = {
              name: addOn.addOnName,
              pricePerPax: addOn.pricePerPax,
              quantity: 0,
              total: 0,
            };
          }
          acc[addOn.addOnName].quantity += 1;
          acc[addOn.addOnName].total += addOn.pricePerPax;
        });
      }
      return acc;
    },
    {} as Record<string, { name: string; pricePerPax: number; quantity: number; total: number }>
  );

  const orderTotal =
    totalGovernmentFee +
    totalServiceFee -
    totalGroupDiscount +
    totalUrgencyFee -
    promoDiscount +
    addOnsTotal;

  return (
    <>
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 self-start sticky top-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h3>

        {applicationId && (
          <div className="mb-4 p-3 bg-brand-surface-alt border border-brand-border rounded-md">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-brand-primary-dark">Application ID:</span>
              <span className="text-sm font-mono text-blue-900">{applicationId}</span>
            </div>
          </div>
        )}

        {selectedVisa ? (
          <div className="space-y-3 text-gray-700">
            <div className="flex justify-between">
              <span>Visa Type:</span>
              <span className="font-medium text-gray-900">{selectedVisa.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Government & Admin Fee:</span>
              <span className="font-medium text-gray-900">
                ${governmentFee.toFixed(2)} x {passengerCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Service Fee:</span>
              <span className="font-medium text-gray-900">
                {isLoadingServiceFee ? (
                  <span className="text-gray-400">Loading...</span>
                ) : (
                  <>
                    ${serviceFee.toFixed(2)} x {passengerCount}
                  </>
                )}
              </span>
            </div>
            {!isLoadingServiceFee && totalGroupDiscount > 0 && (
              <div className="flex justify-between">
                <span>{GROUP_DISCOUNT_LABEL}:</span>
                <span className="font-medium text-green-600">
                  −${groupDiscountPerPax.toFixed(2)} x {passengerCount}
                </span>
              </div>
            )}
            {promoDiscount > 0 && (
              <div className="flex justify-between items-center">
                <span>Promo Code:</span>
                <span className="text-sm font-semibold text-green-600">
                  -$ {promoDiscount.toFixed(2)}
                </span>
              </div>
            )}
            {urgency && totalUrgencyFee > 0 && (
              <div className="flex justify-between">
                <span>{getUrgencyLabel(urgency)}:</span>
                <span className="font-medium text-gray-900">
                  ${urgencyFeePerPax.toFixed(2)} x {passengerCount}
                </span>
              </div>
            )}

            {/* Add-ons Section */}
            {Object.keys(addOnsByType).length > 0 && (
              <>
                <hr className="my-3 border-t border-gray-200" />
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-700">Add-ons:</div>
                  {Object.values(addOnsByType).map((addOn, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        {addOn.name} × {addOn.quantity}
                      </span>
                      <span className="font-medium text-gray-900">${addOn.total.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <hr className="my-3 border-t border-gray-200" />

            <div className="flex justify-between font-bold text-lg text-gray-900">
              <span>Order Total:</span>
              <span>${orderTotal.toFixed(2)}</span>
            </div>

            {passengerCount === 1 ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <span className="font-semibold">Group savings:</span> Traveling with 2+ applicants?
                Save $10–$30 per traveler on our service fee automatically (bigger savings with each
                added traveler).
              </div>
            ) : (
              groupDiscountPerPax > 0 && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <span className="font-semibold">
                    Saving ${(groupDiscountPerPax * passengerCount).toFixed(2)} total
                  </span>{' '}
                  (${groupDiscountPerPax}/traveler off)
                  {passengerCount < 10
                    ? ` — add 1 more traveler to save $${getGroupDiscountPerTraveler(passengerCount + 1)}/traveler.`
                    : ' — maximum $30/traveler group rate unlocked.'}
                </div>
              )
            )}

            <ul className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-xs text-gray-600">
              <li>• Manual form &amp; document formatting check before submission</li>
              <li>• 100% service fee refund if your visa application is rejected</li>
              <li>• 24/7 support via phone, email &amp; WhatsApp</li>
            </ul>

            <div className="text-xs text-gray-500 mt-3">
              <p>
                This is a secure 256-bit SSL encrypted payment. You will not be charged until you
                confirm your payment details on the final step.
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">
            <p>Select a visa type to see your order summary.</p>
          </div>
        )}
      </div>

      {/* Mobile Sticky Total Bar */}
      {selectedVisa && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
          {mobileOpen && (
            <div className="border-b border-slate-200 px-4 py-3 text-xs text-slate-700 space-y-1.5 bg-slate-50">
              <div className="flex justify-between">
                <span>{selectedVisa.name}</span>
                <span className="font-medium">
                  {passengerCount} {passengerCount === 1 ? 'traveler' : 'travelers'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Government &amp; Admin Fee</span>
                <span>${totalGovernmentFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Service Fee</span>
                <span>${totalServiceFee.toFixed(2)}</span>
              </div>
              {totalGroupDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Group Discount</span>
                  <span>-${totalGroupDiscount.toFixed(2)}</span>
                </div>
              )}
              {urgency && totalUrgencyFee > 0 && (
                <div className="flex justify-between">
                  <span>{getUrgencyLabel(urgency)}</span>
                  <span>${totalUrgencyFee.toFixed(2)}</span>
                </div>
              )}
              {addOnsTotal > 0 && (
                <div className="flex justify-between">
                  <span>Add-ons</span>
                  <span>${addOnsTotal.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}
          <div className="flex items-center justify-between px-4 py-3">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex items-center gap-2 text-left"
            >
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">
                  Order Total · {passengerCount} pax
                </p>
                <p className="text-lg font-bold text-slate-900 leading-tight">
                  ${orderTotal.toFixed(2)}{' '}
                  <span className="text-xs font-medium text-blue-700 underline ml-1">
                    {mobileOpen ? 'Hide details' : 'View breakdown'}
                  </span>
                </p>
              </div>
            </button>
            <span className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">
              Pay in Step 3
            </span>
          </div>
        </div>
      )}
    </>
  );
}

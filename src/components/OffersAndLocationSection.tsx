import React from 'react';
import { Clock, ExternalLink, MapPin, Phone, Tag } from 'lucide-react';
import type { CafeSettings } from '../types/cafe.ts';
import { formatPkr } from '../utils/calculations.ts';

interface OffersAndLocationSectionProps {
  settings: CafeSettings;
  onGoToMenu: () => void;
}

export const OffersAndLocationSection: React.FC<OffersAndLocationSectionProps> = ({
  settings,
  onGoToMenu,
}) => {
  const activeOffers = settings.offers.filter((o) => o.isActive);

  return (
    <section className="border-t border-[#E4D7C5] bg-[#EFE8DD]/55 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Promotional Offers */}
        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#D8C7B2] pb-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
                Café Privileges &amp; Delivery Terms
              </p>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#261912] sm:text-3xl">
                Current Offers
              </h2>
            </div>
            <button
              type="button"
              onClick={onGoToMenu}
              className="cursor-pointer text-sm font-semibold text-[#3E271C] underline underline-offset-4 hover:text-[#261912] whitespace-nowrap shrink-0"
            >
              Order from Menu
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {activeOffers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#7A5C49]">
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{offer.codeOrRule}</span>
                  </div>
                  <h3 className="font-display mt-2 text-xl font-semibold text-[#261912]">
                    {offer.title}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#5C4436]">
                    {offer.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#6B5040]">
                    {offer.details}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location & Configurable Karachi Delivery Zones */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Restaurant Verified Location & Contact */}
          <div className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6 sm:p-7 lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
              Location &amp; Counter Pickup
            </p>
            <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#261912]">
              {settings.restaurantName}
            </h3>
            <p className="mt-1 text-sm font-medium text-[#5C4436]">
              {settings.branchName}
            </p>

            <div className="mt-6 space-y-4 text-sm text-[#4A3528]">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3E271C]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#261912]">{settings.address}</p>
                  <p className="text-xs text-[#6B5040]">{settings.city}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#3E271C]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#261912]">{settings.phone}</p>
                  <p className="text-xs text-[#6B5040]">{settings.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#3E271C]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#261912]">
                    {settings.hoursVerified
                      ? settings.openingHours
                      : 'Opening hours not yet verified'}
                  </p>
                  {!settings.hoursVerified && (
                    <p className="text-xs text-[#6B5040]">
                      Administrators can set verified opening hours in Staff Portal.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-[#EFE8DD] pt-5">
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#3E271C] px-4 py-2.5 text-sm font-semibold text-[#3E271C] transition-colors hover:bg-[#3E271C] hover:text-[#FAF7F2]"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Karachi Delivery Zones Table */}
          <div className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6 sm:p-7 lg:col-span-7">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
                  Configurable Delivery Schedule
                </p>
                <h3 className="font-display mt-1 text-xl font-semibold text-[#261912]">
                  Karachi Delivery Zones &amp; Fees
                </h3>
              </div>
              <span className="text-xs text-[#6B5040]">
                Fees excluded from discount
              </span>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4D7C5] text-xs font-semibold text-[#6B5040]">
                    <th className="py-2.5 pr-4">Karachi Area</th>
                    <th className="py-2.5 px-4">Delivery Fee</th>
                    <th className="py-2.5 px-4">Estimated Time</th>
                    <th className="py-2.5 pl-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DD]">
                  {settings.deliveryZones.map((zone) => (
                    <tr key={zone.id} className="text-[#261912]">
                      <td className="py-3 pr-4 font-medium">
                        {zone.name}
                        {zone.isSampleData && (
                          <span className="ml-2 text-xs font-normal text-[#7A5C49]">
                            (Sample)
                          </span>
                        )}
                      </td>
                      <td className="font-mono tabular-nums py-3 px-4 font-medium text-[#3E271C]">
                        {formatPkr(zone.feePkr)}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#6B5040]">
                        {zone.etaVerified
                          ? zone.estimatedMinutes
                          : 'Verified at confirmation'}
                      </td>
                      <td className="py-3 pl-4 text-right text-xs font-semibold">
                        <span
                          className={
                            zone.isAvailable ? 'text-[#2C5E3B]' : 'text-[#8C2F23]'
                          }
                        >
                          {zone.isAvailable ? 'Available' : 'Paused'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

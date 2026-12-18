import React from 'react';
import { ArrowRight, Coffee, MapPin, Tag } from 'lucide-react';
import { CAFE_IMAGES } from '../data/defaultCafeData.ts';
import type { CafeSettings } from '../types/cafe.ts';
import { formatPkr } from '../utils/calculations.ts';

interface HeroSectionProps {
  settings: CafeSettings;
  onOrderNow: () => void;
  onViewOffers: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  onOrderNow,
  onViewOffers,
}) => {
  return (
    <section className="border-b border-[#E4D7C5] bg-[#FAF7F2]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Copy Column */}
          <div className="flex flex-col justify-between rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] p-7 sm:p-10 lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
                Karachi · Organic Espresso &amp; Kitchen
              </p>
              <h1 className="font-display mt-4 text-3xl font-semibold leading-tight tracking-tight text-[#261912] text-balance sm:text-4xl lg:text-[2.65rem]">
                Handcrafted coffee and warm café fare, delivered across Karachi.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#5C4436]">
                Order single-origin espresso, all-day breakfast, toasted sourdough sandwiches, and Belgian bakery desserts for doorstep Cash on Delivery or fresh counter pickup.
              </p>
            </div>

            <div className="mt-8 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOrderNow}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#3E271C] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#261912] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E271C]"
                >
                  <span>Browse Menu</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onViewOffers}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D4C2AA] bg-[#FAF7F2] px-5 py-3 text-sm font-medium text-[#3E271C] transition-colors hover:bg-[#EFE8DD] whitespace-nowrap shrink-0"
                >
                  <span>Offers &amp; Delivery</span>
                </button>
              </div>

              <div className="border-t border-[#EFE8DD] pt-4 text-xs text-[#6B5040]">
                <span className="font-semibold text-[#3E271C]">
                  {settings.discountRatePercent}% Savings:
                </span>{' '}
                Automatically applied on eligible food orders strictly above{' '}
                <span className="font-mono tabular-nums font-medium text-[#261912]">
                  {formatPkr(settings.discountThresholdPkr)}
                </span>
                .
              </div>
            </div>
          </div>

          {/* Right Photography Column */}
          <div className="relative min-h-[280px] overflow-hidden rounded-xl border border-[#E4D7C5] bg-[#3E271C] lg:col-span-7">
            <img
              src={CAFE_IMAGES.hero}
              alt="Esquires Coffee Karachi warm wooden espresso bar and dining tables"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E120C]/80 via-[#1E120C]/20 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-[#FAF7F2]">
              <p className="text-xs font-medium tracking-wide text-[#E4D7C5]">
                {settings.branchName}
              </p>
              <p className="font-display mt-1 text-lg font-medium sm:text-xl">
                {settings.address}
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width 3-Column Café Highlights Strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#E4D7C5] pt-8 sm:grid-cols-3 sm:gap-6">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFE8DD] text-[#3E271C]">
              <Tag className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#261912]">
                10% Off Above {formatPkr(settings.discountThresholdPkr)}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B5040]">
                Applied automatically when eligible food subtotal exceeds{' '}
                {formatPkr(settings.discountThresholdPkr)} (excluding delivery fee).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFE8DD] text-[#3E271C]">
              <Coffee className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#261912]">
                Delivery or Café Pickup
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B5040]">
                Choose Cash on Delivery across active Karachi zones or Rs. 0 counter pickup.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFE8DD] text-[#3E271C]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-sans text-sm font-semibold text-[#261912]">
                Karachi Café Hours
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B5040]">
                {settings.hoursVerified
                  ? settings.openingHours
                  : 'Hours pending verification · Configurable in Admin Portal'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

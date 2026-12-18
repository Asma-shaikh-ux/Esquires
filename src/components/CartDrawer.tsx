import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CafeSettings, CartItem } from '../types/cafe.ts';
import { calculateOrderTotals, formatPkr } from '../utils/calculations.ts';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: CafeSettings;
  onUpdateQuantity: (menuItemId: string, quantity: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  settings,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}) => {
  if (!isOpen) return null;

  const totals = calculateOrderTotals(
    items,
    'pickup',
    null,
    settings.discountThresholdPkr,
    settings.discountRatePercent,
  );

  const amountNeededForDiscount =
    totals.eligibleSubtotalPkr <= settings.discountThresholdPkr
      ? settings.discountThresholdPkr - totals.eligibleSubtotalPkr + 1
      : 0;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#1E120C]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FAF7F2] shadow-2xl border-l border-[#D8C7B2]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E4D7C5] bg-[#FFFFFF] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#3E271C]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#261912]">
              Your Order Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#5C4436] hover:bg-[#EFE8DD]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EFE8DD] text-[#5C4436]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-display mt-4 text-lg font-medium text-[#261912]">
                Your bag is empty
              </p>
              <p className="mt-1.5 max-w-xs text-sm text-[#6B5040]">
                Select freshly brewed coffee, breakfast, sandwiches, or desserts from the menu to begin.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 cursor-pointer rounded-lg bg-[#3E271C] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#261912]"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#6B5040]">
                <span>{items.length} menu item(s)</span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="cursor-pointer font-medium text-[#8C2F23] hover:underline"
                >
                  Clear Cart
                </button>
              </div>

              {/* Itemized List */}
              <ul className="divide-y divide-[#E4D7C5] rounded-xl border border-[#E4D7C5] bg-[#FFFFFF]">
                {items.map((item) => {
                  const lineTotal = item.quantity * item.unitPricePkr;
                  return (
                    <li key={item.menuItemId} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#7A5C49]">{item.category}</p>
                          <h3 className="font-display text-base font-semibold text-[#261912]">
                            {item.name}
                          </h3>
                          <p className="font-mono tabular-nums mt-0.5 text-xs text-[#6B5040]">
                            {formatPkr(item.unitPricePkr)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.menuItemId)}
                          aria-label={`Remove ${item.name} from cart`}
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#7A5C49] hover:bg-[#EFE8DD] hover:text-[#8C2F23]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-[#D8C7B2] bg-[#FAF7F2]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.menuItemId, item.quantity - 1)
                            }
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#3E271C] hover:bg-[#EFE8DD] rounded-l-lg"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="font-mono tabular-nums w-8 text-center text-sm font-medium text-[#261912]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.menuItemId, item.quantity + 1)
                            }
                            aria-label={`Increase quantity of ${item.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center text-[#3E271C] hover:bg-[#EFE8DD] rounded-r-lg"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="font-mono tabular-nums text-sm font-semibold text-[#261912]">
                          {formatPkr(lineTotal)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* 10% Discount Eligibility Box */}
              <div className="rounded-xl border border-[#D8C7B2] bg-[#EFE8DD]/70 p-4 text-xs leading-relaxed text-[#4A3528]">
                {totals.discountApplied ? (
                  <p>
                    <span className="font-semibold text-[#2C5E3B]">
                      10% Discount Applied:
                    </span>{' '}
                    Your eligible food subtotal exceeds{' '}
                    {formatPkr(settings.discountThresholdPkr)}, saving you{' '}
                    <span className="font-mono tabular-nums font-semibold">
                      {formatPkr(totals.discountPkr)}
                    </span>
                    .
                  </p>
                ) : (
                  <p>
                    Add{' '}
                    <span className="font-mono tabular-nums font-semibold text-[#261912]">
                      {formatPkr(amountNeededForDiscount)}
                    </span>{' '}
                    more in eligible items to unlock {settings.discountRatePercent}% off
                    (applies strictly above {formatPkr(settings.discountThresholdPkr)};
                    orders of exactly {formatPkr(settings.discountThresholdPkr)} do not
                    qualify).
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && (
          <div className="border-t border-[#E4D7C5] bg-[#FFFFFF] px-6 py-5">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-[#5C4436]">
                <dt>Cart Subtotal</dt>
                <dd className="font-mono tabular-nums font-medium text-[#261912]">
                  {formatPkr(totals.subtotalPkr)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-[#5C4436]">
                <dt>Discount ({settings.discountRatePercent}%)</dt>
                <dd
                  className={`font-mono tabular-nums font-medium ${
                    totals.discountApplied ? 'text-[#2C5E3B]' : 'text-[#6B5040]'
                  }`}
                >
                  {totals.discountApplied
                    ? `-${formatPkr(totals.discountPkr)}`
                    : formatPkr(0)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-xs text-[#6B5040]">
                <dt>Delivery Fee</dt>
                <dd>Calculated at checkout (Rs. 0 for pickup)</dd>
              </div>
              <div className="flex items-center justify-between border-t border-[#EFE8DD] pt-2.5 text-base font-semibold text-[#261912]">
                <dt>Estimated Total (before delivery)</dt>
                <dd className="font-mono tabular-nums">
                  {formatPkr(totals.subtotalPkr - totals.discountPkr)}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3E271C] px-5 py-3 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#261912]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

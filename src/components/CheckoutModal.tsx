import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { placeOrder } from '../services/cafeApi.ts';
import type {
  CafeSettings,
  CartItem,
  OrderRecord,
  OrderType,
} from '../types/cafe.ts';
import {
  calculateOrderTotals,
  formatPkr,
  isValidPakistanPhone,
} from '../utils/calculations.ts';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: CafeSettings;
  onOrderConfirmed: (order: OrderRecord) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  settings,
  onOrderConfirmed,
}) => {
  const firstActiveZone = useMemo(
    () => settings.deliveryZones.find((z) => z.isAvailable) || null,
    [settings.deliveryZones],
  );

  const [orderType, setOrderType] = useState<OrderType>('delivery');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [areaZoneId, setAreaZoneId] = useState<string>(firstActiveZone?.id || '');
  const [street, setStreet] = useState('');
  const [building, setBuilding] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedZone =
    settings.deliveryZones.find((z) => z.id === areaZoneId) || null;

  const totals = calculateOrderTotals(
    items,
    orderType,
    selectedZone,
    settings.discountThresholdPkr,
    settings.discountRatePercent,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (items.length === 0) {
      setErrorMessage('Your cart is empty.');
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();

    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!isValidPakistanPhone(trimmedPhone)) {
      setErrorMessage(
        'Please enter a valid Pakistan phone number (e.g., 03001234567 or +923001234567).',
      );
      return;
    }

    if (orderType === 'delivery') {
      if (!selectedZone) {
        setErrorMessage('Please select a Karachi delivery area.');
        return;
      }
      if (!selectedZone.isAvailable) {
        setErrorMessage(
          `Delivery to ${selectedZone.name} is currently paused. Please choose an active area or select Café Pickup.`,
        );
        return;
      }
      if (street.trim().length < 3) {
        setErrorMessage('Please enter your complete street address.');
        return;
      }
      if (building.trim().length < 1) {
        setErrorMessage('Please enter your house, apartment, or building number.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        orderType,
        paymentMethod:
          orderType === 'pickup' ? 'Pay at Counter' : 'Cash on Delivery',
        customer: {
          name: trimmedName,
          phone: trimmedPhone,
          ...(orderType === 'delivery' && selectedZone
            ? {
                deliveryAddress: {
                  areaZoneId: selectedZone.id,
                  areaName: selectedZone.name,
                  street: street.trim(),
                  building: building.trim(),
                  instructions: instructions.trim(),
                },
              }
            : {}),
        },
        items: items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
        })),
      });
      onOrderConfirmed(order);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to submit your order.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E120C]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Order checkout"
    >
      <div className="my-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[#D8C7B2] bg-[#FAF7F2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E4D7C5] bg-[#FFFFFF] px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#7A5C49]">
              {settings.restaurantName}
            </p>
            <h2 className="font-display text-xl font-semibold text-[#261912]">
              Checkout &amp; Order Confirmation
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#5C4436] hover:bg-[#EFE8DD]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Form Column */}
          <div className="space-y-6 p-6 sm:p-7 lg:col-span-7">
            {/* Separate Delivery vs Pickup Option */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6B5040]">
                1. Fulfillment Method
              </span>
              <div className="mt-2.5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType('delivery')}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                    orderType === 'delivery'
                      ? 'border-[#3E271C] bg-[#3E271C] text-[#FAF7F2]'
                      : 'border-[#D8C7B2] bg-[#FFFFFF] text-[#3E271C] hover:bg-[#EFE8DD]'
                  }`}
                >
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  <span>Karachi Delivery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('pickup')}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                    orderType === 'pickup'
                      ? 'border-[#3E271C] bg-[#3E271C] text-[#FAF7F2]'
                      : 'border-[#D8C7B2] bg-[#FFFFFF] text-[#3E271C] hover:bg-[#EFE8DD]'
                  }`}
                >
                  <Store className="h-4 w-4" aria-hidden="true" />
                  <span>Café Pickup (Rs. 0)</span>
                </button>
              </div>
            </div>

            {/* Customer Details */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6B5040]">
                2. Customer Details
              </span>
              <div className="mt-2.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-medium text-[#4A3528]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ayesha Siddiqui"
                    className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-medium text-[#4A3528]"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="03001234567"
                    className="font-mono mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Conditional Delivery Address vs Pickup Location */}
            {orderType === 'delivery' ? (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#6B5040]">
                  3. Karachi Delivery Address
                </span>
                <div className="mt-2.5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="checkout-zone"
                      className="block text-xs font-medium text-[#4A3528]"
                    >
                      Delivery Area (Karachi) *
                    </label>
                    <select
                      id="checkout-zone"
                      value={areaZoneId}
                      onChange={(e) => setAreaZoneId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
                    >
                      <option value="">Select delivery zone...</option>
                      {settings.deliveryZones.map((zone) => (
                        <option
                          key={zone.id}
                          value={zone.id}
                          disabled={!zone.isAvailable}
                        >
                          {zone.name} — {formatPkr(zone.feePkr)}
                          {!zone.isAvailable ? ' (Unavailable)' : ''}
                          {zone.etaVerified ? ` · ${zone.estimatedMinutes}` : ''}
                        </option>
                      ))}
                    </select>
                    {selectedZone && (
                      <p className="mt-1.5 text-xs text-[#6B5040]">
                        Delivery Charge:{' '}
                        <span className="font-mono tabular-nums font-semibold text-[#261912]">
                          {formatPkr(selectedZone.feePkr)}
                        </span>{' '}
                        ·{' '}
                        {selectedZone.etaVerified
                          ? `Estimated time: ${selectedZone.estimatedMinutes}`
                          : 'Estimated delivery time will be confirmed by café staff'}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="checkout-street"
                        className="block text-xs font-medium text-[#4A3528]"
                      >
                        Street / Lane / Block *
                      </label>
                      <input
                        id="checkout-street"
                        type="text"
                        required
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="e.g. Khayaban-e-Ittehad, Lane 4"
                        className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="checkout-building"
                        className="block text-xs font-medium text-[#4A3528]"
                      >
                        House / Flat / Building *
                      </label>
                      <input
                        id="checkout-building"
                        type="text"
                        required
                        value={building}
                        onChange={(e) => setBuilding(e.target.value)}
                        placeholder="e.g. Plot 18-C, Apt 4B"
                        className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-instructions"
                      className="block text-xs font-medium text-[#4A3528]"
                    >
                      Delivery Instructions (Optional)
                    </label>
                    <input
                      id="checkout-instructions"
                      type="text"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Landmark, gate code, or call upon arrival"
                      className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-4">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#3E271C]"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-semibold text-[#261912]">
                      Pickup Location: {settings.branchName}
                    </p>
                    <p className="mt-0.5 text-[#5C4436]">{settings.address}</p>
                    <p className="mt-1 text-xs text-[#6B5040]">
                      {settings.hoursVerified
                        ? `Hours: ${settings.openingHours}`
                        : 'Opening hours pending verification in Admin Settings'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Option */}
            <div className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B5040]">
                    Payment Method
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#261912]">
                    {orderType === 'delivery'
                      ? 'Cash on Delivery (COD)'
                      : 'Pay at Café Counter'}
                  </p>
                </div>
                <CheckCircle2
                  className="h-5 w-5 text-[#2C5E3B]"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 text-xs text-[#6B5040]">
                No card details collected or stored online. Pay in cash upon{' '}
                {orderType === 'delivery' ? 'delivery' : 'pickup'}.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#8C2F23]/30 bg-[#8C2F23]/10 p-3.5 text-sm text-[#6E1F16]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Right Summary Table Column */}
          <div className="flex flex-col justify-between border-t border-[#E4D7C5] bg-[#FFFFFF] p-6 sm:p-7 lg:col-span-5 lg:border-l lg:border-t-0">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#261912]">
                Order Summary
              </h3>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4D7C5] text-[#6B5040]">
                      <th className="py-2 pr-2 font-semibold">Item</th>
                      <th className="py-2 px-2 text-center font-semibold">Qty</th>
                      <th className="py-2 px-2 text-right font-semibold">Price</th>
                      <th className="py-2 pl-2 text-right font-semibold">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DD]">
                    {items.map((item) => (
                      <tr key={item.menuItemId} className="text-[#261912]">
                        <td className="py-2.5 pr-2 font-medium">{item.name}</td>
                        <td className="font-mono tabular-nums py-2.5 px-2 text-center">
                          {item.quantity}
                        </td>
                        <td className="font-mono tabular-nums py-2.5 px-2 text-right text-[#5C4436]">
                          {formatPkr(item.unitPricePkr)}
                        </td>
                        <td className="font-mono tabular-nums py-2.5 pl-2 text-right font-medium">
                          {formatPkr(item.quantity * item.unitPricePkr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Breakdown */}
              <dl className="mt-5 space-y-2.5 border-t border-[#E4D7C5] pt-4 text-sm">
                <div className="flex items-center justify-between text-[#5C4436]">
                  <dt>Cart Subtotal</dt>
                  <dd className="font-mono tabular-nums font-medium text-[#261912]">
                    {formatPkr(totals.subtotalPkr)}
                  </dd>
                </div>

                <div className="flex items-center justify-between text-[#5C4436]">
                  <dt>
                    Discount ({settings.discountRatePercent}% above{' '}
                    {formatPkr(settings.discountThresholdPkr)})
                  </dt>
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

                <div className="flex items-center justify-between text-[#5C4436]">
                  <dt>
                    Delivery Fee{' '}
                    {orderType === 'delivery' && selectedZone
                      ? `(${selectedZone.name})`
                      : '(Pickup)'}
                  </dt>
                  <dd className="font-mono tabular-nums font-medium text-[#261912]">
                    {formatPkr(totals.deliveryFeePkr)}
                  </dd>
                </div>

                <div className="flex items-center justify-between border-t border-[#D8C7B2] pt-3 text-base font-bold text-[#261912]">
                  <dt>Final Payable Amount</dt>
                  <dd className="font-mono tabular-nums text-lg text-[#3E271C]">
                    {formatPkr(totals.finalTotalPkr)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-lg bg-[#3E271C] px-5 py-3.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#261912] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Confirming Order...'
                  : `Place Order · ${formatPkr(totals.finalTotalPkr)}`}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full cursor-pointer rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-5 py-2.5 text-sm font-medium text-[#4A3528] hover:bg-[#EFE8DD]"
              >
                Back to Cart
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

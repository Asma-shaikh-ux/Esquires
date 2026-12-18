import React from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import type { CafeSettings, OrderRecord, OrderStatus } from '../types/cafe.ts';
import { formatPkr } from '../utils/calculations.ts';

interface DigitalReceiptProps {
  order: OrderRecord;
  settings: CafeSettings;
  onClose: () => void;
}

const PROGRESS_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
];

export const DigitalReceipt: React.FC<DigitalReceiptProps> = ({
  order,
  settings,
  onClose,
}) => {
  const currentStepIndex = PROGRESS_STEPS.indexOf(order.status);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E120C]/60 p-4 backdrop-blur-[2px] print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label={`Digital receipt for order ${order.orderNumber}`}
    >
      <div className="print-only-container my-auto w-full max-w-2xl rounded-2xl border border-[#D8C7B2] bg-[#FFFFFF] p-6 shadow-2xl sm:p-8">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print mb-6 flex items-center justify-between border-b border-[#EFE8DD] pb-4">
          <div className="flex items-center gap-2 text-[#2C5E3B]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span className="text-sm font-semibold">Digital Order Receipt</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#3E271C] px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#261912]"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#D8C7B2] text-[#5C4436] hover:bg-[#EFE8DD]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Receipt Header */}
        <div className="border-b border-[#E4D7C5] pb-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#261912]">
                {settings.restaurantName}
              </h2>
              <p className="text-xs text-[#6B5040]">
                {settings.branchName} · {settings.address}
              </p>
              <p className="text-xs text-[#6B5040]">{settings.phone}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#6B5040]">Order Number</p>
              <p className="font-mono tabular-nums text-base font-bold text-[#3E271C]">
                {order.orderNumber}
              </p>
              <p className="mt-0.5 text-xs text-[#6B5040]">
                {new Date(order.createdAt).toLocaleString('en-PK', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </div>
          </div>

          {/* Order Status Timeline */}
          <div className="mt-5 rounded-xl border border-[#E4D7C5] bg-[#FAF7F2] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#4A3528]">Current Status</span>
              <span
                className={`font-semibold ${
                  order.status === 'Rejected'
                    ? 'text-[#8C2F23]'
                    : order.status === 'Delivered'
                      ? 'text-[#2C5E3B]'
                      : 'text-[#3E271C]'
                }`}
              >
                {order.status}
              </span>
            </div>

            {order.status === 'Rejected' ? (
              <p className="mt-2 text-xs text-[#8C2F23]">
                Reason: {order.rejectionReason || 'Declined by restaurant staff'}
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {PROGRESS_STEPS.map((step, idx) => {
                  const completed = currentStepIndex >= idx;
                  return (
                    <div key={step} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          completed ? 'bg-[#3E271C]' : 'bg-[#E4D7C5]'
                        }`}
                      />
                      <p
                        className={`text-[11px] leading-tight ${
                          completed
                            ? 'font-semibold text-[#261912]'
                            : 'text-[#8E7462]'
                        }`}
                      >
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Customer & Fulfillment Details */}
        <div className="grid grid-cols-1 gap-4 border-b border-[#E4D7C5] py-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#7A5C49]">
              Customer
            </p>
            <p className="mt-1 font-semibold text-[#261912]">{order.customer.name}</p>
            <p className="font-mono text-xs text-[#5C4436]">{order.customer.phone}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#7A5C49]">
              {order.orderType === 'delivery' ? 'Delivery Address' : 'Café Pickup'}
            </p>
            {order.orderType === 'delivery' && order.customer.deliveryAddress ? (
              <div className="mt-1 text-xs text-[#4A3528] space-y-0.5">
                <p className="font-semibold text-[#261912]">
                  {order.customer.deliveryAddress.areaName}
                </p>
                <p>
                  {order.customer.deliveryAddress.building},{' '}
                  {order.customer.deliveryAddress.street}
                </p>
                {order.customer.deliveryAddress.instructions && (
                  <p className="text-[#6B5040]">
                    Note: {order.customer.deliveryAddress.instructions}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-1 text-xs text-[#4A3528]">
                Counter pickup at {settings.branchName}
              </p>
            )}
            <p className="mt-1 text-xs text-[#6B5040]">
              Payment: <span className="font-medium">{order.paymentMethod}</span> ·{' '}
              {order.estimatedDeliveryText}
            </p>
          </div>
        </div>

        {/* Itemized Table */}
        <div className="py-4">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4D7C5] text-xs font-semibold text-[#6B5040]">
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 px-3 text-center">Qty</th>
                <th className="py-2 px-3 text-right">Unit Price</th>
                <th className="py-2 pl-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DD]">
              {order.items.map((line) => (
                <tr key={line.menuItemId} className="text-[#261912]">
                  <td className="py-2.5 pr-3 font-medium">{line.name}</td>
                  <td className="font-mono tabular-nums py-2.5 px-3 text-center">
                    {line.quantity}
                  </td>
                  <td className="font-mono tabular-nums py-2.5 px-3 text-right text-[#5C4436]">
                    {formatPkr(line.unitPricePkr)}
                  </td>
                  <td className="font-mono tabular-nums py-2.5 pl-3 text-right font-medium">
                    {formatPkr(line.lineSubtotalPkr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="mt-4 space-y-2 border-t border-[#E4D7C5] pt-4 text-sm">
            <div className="flex justify-between text-[#5C4436]">
              <dt>Cart Subtotal</dt>
              <dd className="font-mono tabular-nums font-medium text-[#261912]">
                {formatPkr(order.totals.subtotalPkr)}
              </dd>
            </div>
            <div className="flex justify-between text-[#5C4436]">
              <dt>Discount (10% above Rs. 1,500)</dt>
              <dd className="font-mono tabular-nums font-medium text-[#2C5E3B]">
                {order.totals.discountApplied
                  ? `-${formatPkr(order.totals.discountPkr)}`
                  : formatPkr(0)}
              </dd>
            </div>
            <div className="flex justify-between text-[#5C4436]">
              <dt>Delivery Fee</dt>
              <dd className="font-mono tabular-nums font-medium text-[#261912]">
                {formatPkr(order.totals.deliveryFeePkr)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#D8C7B2] pt-2.5 text-base font-bold text-[#261912]">
              <dt>Final Payable Amount</dt>
              <dd className="font-mono tabular-nums text-lg text-[#3E271C]">
                {formatPkr(order.totals.finalTotalPkr)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};

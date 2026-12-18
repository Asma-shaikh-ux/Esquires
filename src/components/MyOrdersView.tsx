import React, { useEffect, useState } from 'react';
import { FileText, RefreshCw, Search } from 'lucide-react';
import { fetchMyOrders, verifyAndLookupOrder } from '../services/cafeApi.ts';
import type { OrderRecord } from '../types/cafe.ts';
import { formatPkr } from '../utils/calculations.ts';

interface MyOrdersViewProps {
  onViewReceipt: (order: OrderRecord) => void;
  onGoToMenu: () => void;
}

export const MyOrdersView: React.FC<MyOrdersViewProps> = ({
  onViewReceipt,
  onGoToMenu,
}) => {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [lookupOrderNumber, setLookupOrderNumber] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const list = await fetchMyOrders();
      setOrders(list);
    } catch {
      // Keep current list on transient error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleVerifyLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupBusy(true);
    try {
      const found = await verifyAndLookupOrder(lookupOrderNumber, lookupPhone);
      setOrders((prev) => {
        const filtered = prev.filter((o) => o.orderNumber !== found.orderNumber);
        return [found, ...filtered];
      });
      setLookupOrderNumber('');
      setLookupPhone('');
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Unable to find matching order.',
      );
    } finally {
      setLookupBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-4 border-b border-[#E4D7C5] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
            Order Tracking &amp; Receipts
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#261912]">
            My Orders
          </h1>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#3E271C] hover:bg-[#EFE8DD] whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Secure Order Lookup by Order Number + Phone */}
      <form
        onSubmit={handleVerifyLookup}
        className="mt-6 rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] p-5 sm:p-6"
      >
        <h2 className="font-display text-base font-semibold text-[#261912]">
          Track an Order from Another Device
        </h2>
        <p className="mt-1 text-xs text-[#6B5040]">
          For your privacy, order details are only shown when both your Order ID and phone number match.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={lookupOrderNumber}
            onChange={(e) => setLookupOrderNumber(e.target.value)}
            placeholder="Order ID (e.g. ESQ-2026-1042)"
            required
            className="font-mono rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
          />
          <input
            type="tel"
            value={lookupPhone}
            onChange={(e) => setLookupPhone(e.target.value)}
            placeholder="Phone (e.g. 03001234567)"
            required
            className="font-mono rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
          />
          <button
            type="submit"
            disabled={lookupBusy}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3E271C] px-4 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#261912]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{lookupBusy ? 'Checking...' : 'Find Order'}</span>
          </button>
        </div>
        {lookupError && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-[#8C2F23]">
            {lookupError}
          </p>
        )}
      </form>

      {/* Orders List */}
      {loading && orders.length === 0 ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-xl border border-[#E4D7C5] bg-[#EFE8DD]/60"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] p-10 text-center">
          <p className="font-display text-lg font-medium text-[#261912]">
            No recent orders on this device
          </p>
          <p className="mt-1 text-sm text-[#6B5040]">
            Place an order from the menu or use the lookup form above to track an existing order.
          </p>
          <button
            type="button"
            onClick={onGoToMenu}
            className="mt-4 cursor-pointer rounded-lg bg-[#3E271C] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#261912]"
          >
            Browse Menu
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] p-6"
            >
              <div className="flex flex-col gap-4 border-b border-[#EFE8DD] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5040]">
                    <span className="font-mono tabular-nums font-semibold text-[#3E271C]">
                      {order.orderNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(order.createdAt).toLocaleString('en-PK', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {order.orderType === 'delivery'
                        ? `Delivery (${order.customer.deliveryAddress?.areaName || 'Karachi'})`
                        : 'Café Pickup'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#261912]">
                    Status:{' '}
                    <span
                      className={
                        order.status === 'Rejected'
                          ? 'text-[#8C2F23]'
                          : order.status === 'Delivered'
                            ? 'text-[#2C5E3B]'
                            : 'text-[#3E271C]'
                      }
                    >
                      {order.status}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#6B5040]">Total Payable</p>
                    <p className="font-mono tabular-nums text-lg font-bold text-[#261912]">
                      {formatPkr(order.totals.finalTotalPkr)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewReceipt(order)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#3E271C] px-4 py-2 text-xs font-semibold text-[#3E271C] hover:bg-[#3E271C] hover:text-[#FAF7F2] whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>View Receipt</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#5C4436]">
                {order.items.map((line) => (
                  <span key={line.menuItemId}>
                    <span className="font-mono tabular-nums font-semibold">
                      {line.quantity}×
                    </span>{' '}
                    {line.name}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

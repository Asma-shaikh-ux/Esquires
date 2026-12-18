import type {
  CartItem,
  DeliveryZone,
  OrderItemLine,
  OrderTotals,
  OrderType,
} from '../types/cafe.ts';

export const DISCOUNT_THRESHOLD_PKR = 1500;
export const DISCOUNT_RATE = 0.1;

export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs. ${safe.toLocaleString('en-PK')}`;
}

export function calculateOrderTotals(
  items: Pick<CartItem, 'quantity' | 'unitPricePkr' | 'isDiscountEligible'>[],
  orderType: OrderType,
  selectedZone?: DeliveryZone | null,
  thresholdPkr: number = DISCOUNT_THRESHOLD_PKR,
  discountRatePercent: number = 10,
): OrderTotals {
  let subtotalPkr = 0;
  let eligibleSubtotalPkr = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    const line = qty * Math.max(0, item.unitPricePkr);
    subtotalPkr += line;
    if (item.isDiscountEligible) {
      eligibleSubtotalPkr += line;
    }
  }

  // Strictly greater than threshold (orders of exactly Rs. 1,500 do NOT qualify).
  // Delivery fee never counts toward discount eligibility.
  const discountApplied = eligibleSubtotalPkr > thresholdPkr;
  const discountPkr = discountApplied
    ? Math.round(eligibleSubtotalPkr * (discountRatePercent / 100))
    : 0;

  const deliveryFeePkr =
    orderType === 'delivery' && selectedZone && selectedZone.isAvailable
      ? Math.max(0, selectedZone.feePkr)
      : 0;

  const finalTotalPkr = Math.max(0, subtotalPkr - discountPkr + deliveryFeePkr);

  return {
    subtotalPkr,
    eligibleSubtotalPkr,
    discountPkr,
    deliveryFeePkr,
    finalTotalPkr,
    discountApplied,
  };
}

export function buildOrderLineItems(items: CartItem[]): OrderItemLine[] {
  return items.map((item) => ({
    menuItemId: item.menuItemId,
    name: item.name,
    category: item.category,
    quantity: item.quantity,
    unitPricePkr: item.unitPricePkr,
    lineSubtotalPkr: item.quantity * item.unitPricePkr,
    isDiscountEligible: item.isDiscountEligible,
  }));
}

export function normalizePakistanPhone(raw: string): string {
  return raw.replace(/[\s\-()]/g, '').trim();
}

export function isValidPakistanPhone(raw: string): boolean {
  const normalized = normalizePakistanPhone(raw);
  // Accepts 03XX-XXXXXXX (11 digits) or +923XXXXXXXXX (13 chars) or landline 021XXXXXXXX
  return /^(\+923\d{9}|03\d{9}|021\d{7,8})$/.test(normalized);
}

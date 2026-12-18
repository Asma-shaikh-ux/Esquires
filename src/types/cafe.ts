export type MenuCategory =
  | 'Coffee'
  | 'Breakfast'
  | 'Sandwiches'
  | 'Desserts'
  | 'Beverages';

export type OrderType = 'delivery' | 'pickup';

export type PaymentMethod = 'Cash on Delivery' | 'Pay at Counter';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Rejected';

export type StaffRole = 'staff' | 'admin';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  pricePkr: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured?: boolean;
  isSampleData: boolean;
  isDiscountEligible: boolean;
  prepNotes?: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  feePkr: number;
  isAvailable: boolean;
  etaVerified: boolean;
  estimatedMinutes: string;
  isSampleData: boolean;
}

export interface CafeSettings {
  restaurantName: string;
  branchName: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  googleMapsUrl: string;
  openingHours: string;
  hoursVerified: boolean;
  discountThresholdPkr: number;
  discountRatePercent: number;
  sampleDataNotice: string;
  deliveryZones: DeliveryZone[];
  offers: PromotionalOffer[];
}

export interface PromotionalOffer {
  id: string;
  title: string;
  subtitle: string;
  details: string;
  codeOrRule: string;
  isActive: boolean;
}

export interface CartItem {
  menuItemId: string;
  name: string;
  category: MenuCategory;
  unitPricePkr: number;
  quantity: number;
  imageUrl: string;
  isDiscountEligible: boolean;
}

export interface DeliveryAddress {
  areaZoneId: string;
  areaName: string;
  street: string;
  building: string;
  instructions: string;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  deliveryAddress?: DeliveryAddress;
}

export interface OrderItemLine {
  menuItemId: string;
  name: string;
  category: MenuCategory;
  quantity: number;
  unitPricePkr: number;
  lineSubtotalPkr: number;
  isDiscountEligible: boolean;
}

export interface OrderTotals {
  subtotalPkr: number;
  eligibleSubtotalPkr: number;
  discountPkr: number;
  deliveryFeePkr: number;
  finalTotalPkr: number;
  discountApplied: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  accessToken?: string;
  createdAt: string;
  updatedAt: string;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  rejectionReason?: string;
  customer: CustomerDetails;
  items: OrderItemLine[];
  totals: OrderTotals;
  estimatedDeliveryText: string;
}

export interface LocalOrderReference {
  orderNumber: string;
  accessToken: string;
  createdAt: string;
}

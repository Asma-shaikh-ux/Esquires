import {
  DEFAULT_CAFE_SETTINGS,
  DEFAULT_MENU_ITEMS,
} from '../data/defaultCafeData.ts';
import type {
  CafeSettings,
  CartItem,
  CustomerDetails,
  LocalOrderReference,
  MenuItem,
  OrderRecord,
  OrderStatus,
  OrderType,
  PaymentMethod,
  StaffRole,
} from '../types/cafe.ts';

const CART_STORAGE_KEY = 'esquires_karachi_cart_v1';
const MY_ORDERS_STORAGE_KEY = 'esquires_karachi_my_orders_v1';
const STAFF_TOKEN_KEY = 'esquires_karachi_staff_token_v1';

export function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item.menuItemId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.unitPricePkr === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function saveStoredCart(items: CartItem[]): void {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredOrderRefs(): LocalOrderReference[] {
  try {
    const raw = localStorage.getItem(MY_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (ref): ref is LocalOrderReference =>
        Boolean(ref) &&
        typeof ref.orderNumber === 'string' &&
        typeof ref.accessToken === 'string',
    );
  } catch {
    return [];
  }
}

export function saveStoredOrderRef(ref: LocalOrderReference): void {
  const existing = loadStoredOrderRefs().filter(
    (r) => r.orderNumber !== ref.orderNumber,
  );
  const next = [ref, ...existing].slice(0, 25);
  try {
    localStorage.setItem(MY_ORDERS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStaffToken(): string | null {
  try {
    return sessionStorage.getItem(STAFF_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStaffToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(STAFF_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(STAFF_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Server returned non-JSON response');
  }
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchMenu(): Promise<MenuItem[]> {
  try {
    const res = await fetch('/api/menu');
    const data = await parseJsonResponse<{ items: MenuItem[] }>(res);
    return data.items;
  } catch {
    return DEFAULT_MENU_ITEMS;
  }
}

export async function fetchSettings(): Promise<CafeSettings> {
  try {
    const res = await fetch('/api/settings');
    const data = await parseJsonResponse<{ settings: CafeSettings }>(res);
    return data.settings;
  } catch {
    return DEFAULT_CAFE_SETTINGS;
  }
}

export async function placeOrder(payload: {
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  customer: CustomerDetails;
  items: Array<{ menuItemId: string; quantity: number }>;
}): Promise<OrderRecord> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ order: OrderRecord }>(res);
  if (data.order.accessToken) {
    saveStoredOrderRef({
      orderNumber: data.order.orderNumber,
      accessToken: data.order.accessToken,
      createdAt: data.order.createdAt,
    });
  }
  return data.order;
}

export async function fetchMyOrders(): Promise<OrderRecord[]> {
  const refs = loadStoredOrderRefs();
  if (refs.length === 0) return [];
  const res = await fetch('/api/orders/lookup-batch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refs }),
  });
  const data = await parseJsonResponse<{ orders: OrderRecord[] }>(res);
  return data.orders;
}

export async function verifyAndLookupOrder(
  orderNumber: string,
  phone: string,
): Promise<OrderRecord> {
  const res = await fetch('/api/orders/verify-lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderNumber, phone }),
  });
  const data = await parseJsonResponse<{ order: OrderRecord }>(res);
  if (data.order.accessToken) {
    saveStoredOrderRef({
      orderNumber: data.order.orderNumber,
      accessToken: data.order.accessToken,
      createdAt: data.order.createdAt,
    });
  }
  return data.order;
}

export async function staffLogin(
  passcode: string,
): Promise<{ token: string; role: StaffRole }> {
  const res = await fetch('/api/staff/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await parseJsonResponse<{ token: string; role: StaffRole }>(res);
  setStaffToken(data.token);
  return data;
}

export async function checkStaffSession(): Promise<StaffRole | null> {
  const token = getStaffToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/staff/session', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseJsonResponse<{ role: StaffRole }>(res);
    return data.role;
  } catch {
    setStaffToken(null);
    return null;
  }
}

export async function fetchStaffOrders(): Promise<OrderRecord[]> {
  const token = getStaffToken();
  if (!token) throw new Error('Staff session required.');
  const res = await fetch('/api/staff/orders', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonResponse<{ orders: OrderRecord[] }>(res);
  return data.orders;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  rejectionReason?: string,
): Promise<OrderRecord> {
  const token = getStaffToken();
  if (!token) throw new Error('Staff session required.');
  const res = await fetch(`/api/staff/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status, rejectionReason }),
  });
  const data = await parseJsonResponse<{ order: OrderRecord }>(res);
  return data.order;
}

export async function adminCreateMenuItem(
  item: Omit<MenuItem, 'id'>,
): Promise<MenuItem[]> {
  const token = getStaffToken();
  if (!token) throw new Error('Administrator session required.');
  const res = await fetch('/api/admin/menu', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(item),
  });
  const data = await parseJsonResponse<{ menu: MenuItem[] }>(res);
  return data.menu;
}

export async function adminUpdateMenuItem(
  itemId: string,
  updates: Partial<MenuItem>,
): Promise<MenuItem[]> {
  const token = getStaffToken();
  if (!token) throw new Error('Administrator session required.');
  const res = await fetch(`/api/admin/menu/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updates),
  });
  const data = await parseJsonResponse<{ menu: MenuItem[] }>(res);
  return data.menu;
}

export async function adminDeleteMenuItem(itemId: string): Promise<MenuItem[]> {
  const token = getStaffToken();
  if (!token) throw new Error('Administrator session required.');
  const res = await fetch(`/api/admin/menu/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await parseJsonResponse<{ menu: MenuItem[] }>(res);
  return data.menu;
}

export async function adminUpdateSettings(
  settings: CafeSettings,
): Promise<CafeSettings> {
  const token = getStaffToken();
  if (!token) throw new Error('Administrator session required.');
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });
  const data = await parseJsonResponse<{ settings: CafeSettings }>(res);
  return data.settings;
}

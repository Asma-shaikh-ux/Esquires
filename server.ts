import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_CAFE_SETTINGS,
  DEFAULT_MENU_ITEMS,
} from './src/data/defaultCafeData.ts';
import type {
  CafeSettings,
  MenuCategory,
  MenuItem,
  OrderItemLine,
  OrderRecord,
  OrderStatus,
  OrderType,
  PaymentMethod,
  StaffRole,
} from './src/types/cafe.ts';
import {
  calculateOrderTotals,
  isValidPakistanPhone,
  normalizePakistanPhone,
} from './src/utils/calculations.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const STAFF_PASSCODE = process.env.STAFF_ACCESS_CODE || 'ESQ-STAFF-KHI';
const ADMIN_PASSCODE = process.env.ADMIN_ACCESS_CODE || 'ESQ-ADMIN-KHI';
const SESSION_SECRET =
  process.env.SESSION_SECRET || 'esquires-karachi-local-session-secret-key';

interface StoreData {
  menu: MenuItem[];
  settings: CafeSettings;
  orders: OrderRecord[];
  nextOrderSeq: number;
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      if (
        Array.isArray(parsed.menu) &&
        parsed.settings &&
        Array.isArray(parsed.orders)
      ) {
        return {
          menu: parsed.menu,
          settings: parsed.settings,
          orders: parsed.orders,
          nextOrderSeq:
            typeof parsed.nextOrderSeq === 'number' ? parsed.nextOrderSeq : 1042,
        };
      }
    }
  } catch (err) {
    console.error('Failed to read store.json, initializing fresh defaults:', err);
  }

  const initial: StoreData = {
    menu: structuredClone(DEFAULT_MENU_ITEMS),
    settings: structuredClone(DEFAULT_CAFE_SETTINGS),
    orders: [],
    nextOrderSeq: 1042,
  };
  saveStore(initial);
  return initial;
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: StoreData = loadStore();

interface SessionPayload {
  role: StaffRole;
  exp: number;
}

function signSessionToken(role: StaffRole): string {
  const payload: SessionPayload = {
    role,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8'),
    ) as SessionPayload;
    if (
      (payload.role !== 'staff' && payload.role !== 'admin') ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function extractStaffSession(req: express.Request): SessionPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return verifySessionToken(authHeader.slice(7).trim());
}

const VALID_CATEGORIES: MenuCategory[] = [
  'Coffee',
  'Breakfast',
  'Sandwiches',
  'Desserts',
  'Beverages',
];

const VALID_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Rejected',
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Catalog & Configurable Cafe Settings (No customer PII!)
  app.get('/api/menu', (_req, res) => {
    res.json({
      items: store.menu,
    });
  });

  app.get('/api/settings', (_req, res) => {
    res.json({
      settings: store.settings,
    });
  });

  // Place Customer Order — Full Server-Side Validation & Calculation
  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      orderType?: OrderType;
      paymentMethod?: PaymentMethod;
      customer?: {
        name?: string;
        phone?: string;
        deliveryAddress?: {
          areaZoneId?: string;
          street?: string;
          building?: string;
          instructions?: string;
        };
      };
      items?: Array<{ menuItemId?: string; quantity?: number }>;
    };

    const orderType: OrderType =
      body.orderType === 'pickup' ? 'pickup' : 'delivery';
    const paymentMethod: PaymentMethod =
      orderType === 'pickup' ? 'Pay at Counter' : 'Cash on Delivery';

    const customerName = String(body.customer?.name || '').trim();
    const customerPhoneRaw = String(body.customer?.phone || '').trim();

    if (customerName.length < 2 || customerName.length > 80) {
      res.status(400).json({
        error: 'Please enter a valid customer name (2–80 characters).',
      });
      return;
    }

    if (!isValidPakistanPhone(customerPhoneRaw)) {
      res.status(400).json({
        error:
          'Please enter a valid Karachi / Pakistan phone number (e.g., 03001234567 or +923001234567).',
      });
      return;
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({
        error: 'Your cart is empty. Please add at least one item.',
      });
      return;
    }

    if (body.items.length > 40) {
      res.status(400).json({
        error: 'Maximum 40 distinct line items allowed per order.',
      });
      return;
    }

    // Validate every requested item against live menu catalog & availability
    const lineItems: OrderItemLine[] = [];
    for (const reqItem of body.items) {
      const menuItemId = String(reqItem.menuItemId || '').trim();
      const quantity = Math.floor(Number(reqItem.quantity));
      if (!menuItemId || !Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
        res.status(400).json({
          error: 'Invalid item quantity specified.',
        });
        return;
      }

      const catalogItem = store.menu.find((m) => m.id === menuItemId);
      if (!catalogItem) {
        res.status(400).json({
          error: 'One or more selected menu items could not be found.',
        });
        return;
      }
      if (!catalogItem.isAvailable) {
        res.status(409).json({
          error: `"${catalogItem.name}" is currently unavailable and cannot be ordered.`,
        });
        return;
      }

      lineItems.push({
        menuItemId: catalogItem.id,
        name: catalogItem.name,
        category: catalogItem.category,
        quantity,
        unitPricePkr: catalogItem.pricePkr,
        lineSubtotalPkr: quantity * catalogItem.pricePkr,
        isDiscountEligible: catalogItem.isDiscountEligible,
      });
    }

    // Validate Delivery Zone & Complete Address when Delivery is chosen
    let selectedZone = null;
    let deliveryAddress = undefined;
    let estimatedDeliveryText = 'Prepared fresh for café counter pickup';

    if (orderType === 'delivery') {
      const zoneId = String(body.customer?.deliveryAddress?.areaZoneId || '').trim();
      const street = String(body.customer?.deliveryAddress?.street || '').trim();
      const building = String(body.customer?.deliveryAddress?.building || '').trim();
      const instructions = String(
        body.customer?.deliveryAddress?.instructions || '',
      )
        .trim()
        .slice(0, 240);

      selectedZone = store.settings.deliveryZones.find((z) => z.id === zoneId) || null;
      if (!selectedZone) {
        res.status(400).json({
          error: 'Please select a valid Karachi delivery area.',
        });
        return;
      }
      if (!selectedZone.isAvailable) {
        res.status(409).json({
          error: `Delivery is currently unavailable for ${selectedZone.name}. Please choose another active area or select Pickup.`,
        });
        return;
      }
      if (street.length < 3 || street.length > 140) {
        res.status(400).json({
          error: 'Please provide a complete street name/lane for delivery.',
        });
        return;
      }
      if (building.length < 1 || building.length > 120) {
        res.status(400).json({
          error: 'Please provide your house, apartment, or building number.',
        });
        return;
      }

      deliveryAddress = {
        areaZoneId: selectedZone.id,
        areaName: selectedZone.name,
        street,
        building,
        instructions,
      };

      estimatedDeliveryText = selectedZone.etaVerified
        ? `Estimated delivery: ${selectedZone.estimatedMinutes}`
        : 'Delivery ETA will be confirmed once accepted by the café';
    }

    const totals = calculateOrderTotals(
      lineItems,
      orderType,
      selectedZone,
      store.settings.discountThresholdPkr,
      store.settings.discountRatePercent,
    );

    const nowIso = new Date().toISOString();
    const orderNumber = `ESQ-${new Date().getFullYear()}-${store.nextOrderSeq}`;
    store.nextOrderSeq += 1;

    const accessToken = crypto.randomBytes(16).toString('hex');
    const newOrder: OrderRecord = {
      id: crypto.randomUUID(),
      orderNumber,
      accessToken,
      createdAt: nowIso,
      updatedAt: nowIso,
      orderType,
      paymentMethod,
      status: 'Pending',
      customer: {
        name: customerName,
        phone: customerPhoneRaw,
        ...(deliveryAddress ? { deliveryAddress } : {}),
      },
      items: lineItems,
      totals,
      estimatedDeliveryText,
    };

    store.orders.unshift(newOrder);
    saveStore(store);

    res.status(201).json({
      order: newOrder,
    });
  });

  // Customer Order Lookup by verified (orderNumber + accessToken) batch
  app.post('/api/orders/lookup-batch', (req, res) => {
    const body = req.body as {
      refs?: Array<{ orderNumber?: string; accessToken?: string }>;
    };
    const refs = Array.isArray(body.refs) ? body.refs.slice(0, 25) : [];
    const matched: OrderRecord[] = [];

    for (const ref of refs) {
      const orderNum = String(ref.orderNumber || '').trim();
      const token = String(ref.accessToken || '').trim();
      if (!orderNum || !token) continue;
      const found = store.orders.find(
        (o) => o.orderNumber === orderNum && o.accessToken === token,
      );
      if (found) {
        matched.push(found);
      }
    }

    res.json({ orders: matched });
  });

  // Customer Order Lookup by Order Number + Phone Number (never exposes other customers' orders)
  app.post('/api/orders/verify-lookup', (req, res) => {
    const body = req.body as { orderNumber?: string; phone?: string };
    const orderNumber = String(body.orderNumber || '').trim().toUpperCase();
    const phone = normalizePakistanPhone(String(body.phone || ''));

    if (!orderNumber || !phone) {
      res.status(400).json({
        error: 'Both Order ID and phone number are required to look up an order.',
      });
      return;
    }

    const found = store.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber &&
        normalizePakistanPhone(o.customer.phone) === phone,
    );

    if (!found) {
      res.status(404).json({
        error: 'No matching order found for that Order ID and phone number.',
      });
      return;
    }

    res.json({ order: found });
  });

  // Staff & Admin Authentication (Server-side secret comparison)
  app.post('/api/staff/login', (req, res) => {
    const body = req.body as { passcode?: string };
    const passcode = String(body.passcode || '').trim();

    if (!passcode) {
      res.status(400).json({ error: 'Access code is required.' });
      return;
    }

    let role: StaffRole | null = null;
    if (passcode === ADMIN_PASSCODE) {
      role = 'admin';
    } else if (passcode === STAFF_PASSCODE) {
      role = 'staff';
    }

    if (!role) {
      res.status(401).json({ error: 'Invalid staff or administrator access code.' });
      return;
    }

    const token = signSessionToken(role);
    res.json({ token, role });
  });

  app.get('/api/staff/session', (req, res) => {
    const session = extractStaffSession(req);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ role: session.role });
  });

  // Staff: View All Orders (Authorized staff/admin only)
  app.get('/api/staff/orders', (req, res) => {
    const session = extractStaffSession(req);
    if (!session) {
      res.status(401).json({ error: 'Unauthorized: Staff authentication required.' });
      return;
    }
    res.json({
      orders: store.orders.map(({ accessToken: _hidden, ...safeOrder }) => safeOrder),
    });
  });

  // Staff: Accept, Reject, or Update Order Status
  app.patch('/api/staff/orders/:orderId/status', (req, res) => {
    const session = extractStaffSession(req);
    if (!session) {
      res.status(401).json({ error: 'Unauthorized: Staff authentication required.' });
      return;
    }

    const { orderId } = req.params;
    const body = req.body as { status?: OrderStatus; rejectionReason?: string };
    const nextStatus = body.status;

    if (!nextStatus || !VALID_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status provided.' });
      return;
    }

    const target = store.orders.find((o) => o.id === orderId);
    if (!target) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    target.status = nextStatus;
    target.updatedAt = new Date().toISOString();
    if (nextStatus === 'Rejected') {
      target.rejectionReason =
        String(body.rejectionReason || '').trim().slice(0, 200) ||
        'Declined by restaurant staff';
    } else {
      delete target.rejectionReason;
    }

    saveStore(store);

    const { accessToken: _hidden, ...safeOrder } = target;
    res.json({ order: safeOrder });
  });

  // Admin: Manage Menu Items
  app.post('/api/admin/menu', (req, res) => {
    const session = extractStaffSession(req);
    if (!session || session.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Administrator access required.' });
      return;
    }

    const body = req.body as Partial<MenuItem>;
    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim();
    const category = body.category;
    const pricePkr = Math.round(Number(body.pricePkr));

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Item name must be 2–80 characters.' });
      return;
    }
    if (!category || !VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Valid category is required.' });
      return;
    }
    if (!Number.isFinite(pricePkr) || pricePkr <= 0 || pricePkr > 100000) {
      res.status(400).json({ error: 'Price must be a valid PKR amount.' });
      return;
    }

    const newItem: MenuItem = {
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      name,
      category,
      description: description || 'Freshly prepared to order at Esquires Coffee Karachi.',
      pricePkr,
      imageUrl: String(body.imageUrl || '').trim() || DEFAULT_MENU_ITEMS[0].imageUrl,
      isAvailable: body.isAvailable !== false,
      isFeatured: Boolean(body.isFeatured),
      isSampleData: Boolean(body.isSampleData),
      isDiscountEligible: body.isDiscountEligible !== false,
      prepNotes: String(body.prepNotes || '').trim().slice(0, 120),
    };

    store.menu.unshift(newItem);
    saveStore(store);
    res.status(201).json({ item: newItem, menu: store.menu });
  });

  app.patch('/api/admin/menu/:itemId', (req, res) => {
    const session = extractStaffSession(req);
    if (!session || session.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Administrator access required.' });
      return;
    }

    const { itemId } = req.params;
    const item = store.menu.find((m) => m.id === itemId);
    if (!item) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }

    const body = req.body as Partial<MenuItem>;
    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      item.name = body.name.trim().slice(0, 80);
    }
    if (typeof body.description === 'string') {
      item.description = body.description.trim().slice(0, 300);
    }
    if (body.category && VALID_CATEGORIES.includes(body.category)) {
      item.category = body.category;
    }
    if (body.pricePkr !== undefined) {
      const price = Math.round(Number(body.pricePkr));
      if (!Number.isFinite(price) || price <= 0 || price > 100000) {
        res.status(400).json({ error: 'Invalid PKR price.' });
        return;
      }
      item.pricePkr = price;
    }
    if (typeof body.isAvailable === 'boolean') {
      item.isAvailable = body.isAvailable;
    }
    if (typeof body.isFeatured === 'boolean') {
      item.isFeatured = body.isFeatured;
    }
    if (typeof body.isSampleData === 'boolean') {
      item.isSampleData = body.isSampleData;
    }
    if (typeof body.isDiscountEligible === 'boolean') {
      item.isDiscountEligible = body.isDiscountEligible;
    }
    if (typeof body.prepNotes === 'string') {
      item.prepNotes = body.prepNotes.trim().slice(0, 120);
    }

    saveStore(store);
    res.json({ item, menu: store.menu });
  });

  app.delete('/api/admin/menu/:itemId', (req, res) => {
    const session = extractStaffSession(req);
    if (!session || session.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Administrator access required.' });
      return;
    }

    const { itemId } = req.params;
    const before = store.menu.length;
    store.menu = store.menu.filter((m) => m.id !== itemId);
    if (store.menu.length === before) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    saveStore(store);
    res.json({ menu: store.menu });
  });

  // Admin: Update Configurable Cafe Settings & Delivery Zones
  app.put('/api/admin/settings', (req, res) => {
    const session = extractStaffSession(req);
    if (!session || session.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Administrator access required.' });
      return;
    }

    const body = req.body as Partial<CafeSettings>;
    const next: CafeSettings = {
      ...store.settings,
      restaurantName:
        typeof body.restaurantName === 'string' && body.restaurantName.trim()
          ? body.restaurantName.trim().slice(0, 80)
          : store.settings.restaurantName,
      branchName:
        typeof body.branchName === 'string' && body.branchName.trim()
          ? body.branchName.trim().slice(0, 100)
          : store.settings.branchName,
      address:
        typeof body.address === 'string' && body.address.trim()
          ? body.address.trim().slice(0, 200)
          : store.settings.address,
      city:
        typeof body.city === 'string' && body.city.trim()
          ? body.city.trim().slice(0, 60)
          : store.settings.city,
      phone:
        typeof body.phone === 'string' && body.phone.trim()
          ? body.phone.trim().slice(0, 60)
          : store.settings.phone,
      email:
        typeof body.email === 'string' && body.email.trim()
          ? body.email.trim().slice(0, 100)
          : store.settings.email,
      googleMapsUrl:
        typeof body.googleMapsUrl === 'string' && body.googleMapsUrl.trim()
          ? body.googleMapsUrl.trim().slice(0, 300)
          : store.settings.googleMapsUrl,
      openingHours:
        typeof body.openingHours === 'string' && body.openingHours.trim()
          ? body.openingHours.trim().slice(0, 160)
          : store.settings.openingHours,
      hoursVerified:
        typeof body.hoursVerified === 'boolean'
          ? body.hoursVerified
          : store.settings.hoursVerified,
      sampleDataNotice:
        typeof body.sampleDataNotice === 'string'
          ? body.sampleDataNotice.trim().slice(0, 260)
          : store.settings.sampleDataNotice,
      deliveryZones: Array.isArray(body.deliveryZones)
        ? body.deliveryZones.map((z) => ({
            id: String(z.id || `zone-${crypto.randomUUID().slice(0, 6)}`),
            name: String(z.name || 'Karachi Zone').trim().slice(0, 80),
            feePkr: Math.max(0, Math.round(Number(z.feePkr) || 0)),
            isAvailable: Boolean(z.isAvailable),
            etaVerified: Boolean(z.etaVerified),
            estimatedMinutes: String(z.estimatedMinutes || '').trim().slice(0, 40),
            isSampleData: Boolean(z.isSampleData),
          }))
        : store.settings.deliveryZones,
      offers: Array.isArray(body.offers)
        ? body.offers
        : store.settings.offers,
    };

    store.settings = next;
    saveStore(store);
    res.json({ settings: store.settings });
  });

  // Vite integration in dev / Static dist in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Esquires Coffee Karachi server running on http://localhost:${PORT}`);
  });
}

startServer();

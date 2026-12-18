import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { CAFE_IMAGES } from '../data/defaultCafeData.ts';
import {
  adminCreateMenuItem,
  adminDeleteMenuItem,
  adminUpdateMenuItem,
  adminUpdateSettings,
  checkStaffSession,
  fetchStaffOrders,
  setStaffToken,
  staffLogin,
  updateOrderStatus,
} from '../services/cafeApi.ts';
import type {
  CafeSettings,
  DeliveryZone,
  MenuCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  StaffRole,
} from '../types/cafe.ts';
import { formatPkr } from '../utils/calculations.ts';

interface StaffPortalProps {
  menu: MenuItem[];
  settings: CafeSettings;
  onMenuUpdated: (menu: MenuItem[]) => void;
  onSettingsUpdated: (settings: CafeSettings) => void;
}

type StaffTab = 'orders' | 'menu' | 'settings';

const STATUS_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Rejected',
];

const CATEGORIES: MenuCategory[] = [
  'Coffee',
  'Breakfast',
  'Sandwiches',
  'Desserts',
  'Beverages',
];

export const StaffPortal: React.FC<StaffPortalProps> = ({
  menu,
  settings,
  onMenuUpdated,
  onSettingsUpdated,
}) => {
  const [role, setRole] = useState<StaffRole | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<StaffTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Admin: Add Menu Item State
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<MenuCategory>('Coffee');
  const [newItemPrice, setNewItemPrice] = useState('750');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemSample, setNewItemSample] = useState(false);

  // Admin: Editable Settings Draft
  const [settingsDraft, setSettingsDraft] = useState<CafeSettings>(settings);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('200');
  const [newZoneEta, setNewZoneEta] = useState('35–45 mins');

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const list = await fetchStaffOrders();
      setOrders(list);
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Unable to load orders.',
      );
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    checkStaffSession().then((sessionRole) => {
      if (!mounted) return;
      setRole(sessionRole);
      setCheckingSession(false);
      if (sessionRole) {
        loadOrders();
      }
    });
    return () => {
      mounted = false;
    };
  }, [loadOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await staffLogin(passcode);
      setRole(res.role);
      setPasscode('');
      await loadOrders();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setStaffToken(null);
    setRole(null);
    setOrders([]);
    setActiveTab('orders');
  };

  const handleStatusChange = async (
    orderId: string,
    nextStatus: OrderStatus,
    rejectionReason?: string,
  ) => {
    setActionMessage(null);
    try {
      const updated = await updateOrderStatus(orderId, nextStatus, rejectionReason);
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o)),
      );
      setActionMessage(`Order ${updated.orderNumber} updated to ${updated.status}.`);
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Failed to update order status.',
      );
    }
  };

  const handleCreateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    try {
      const updatedMenu = await adminCreateMenuItem({
        name: newItemName.trim(),
        category: newItemCategory,
        pricePkr: Number(newItemPrice),
        description: newItemDesc.trim(),
        imageUrl: CAFE_IMAGES[newItemCategory],
        isAvailable: true,
        isFeatured: false,
        isSampleData: newItemSample,
        isDiscountEligible: true,
      });
      onMenuUpdated(updatedMenu);
      setNewItemName('');
      setNewItemDesc('');
      setActionMessage('New menu item added.');
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Could not create menu item.',
      );
    }
  };

  const handleToggleItemAvailability = async (item: MenuItem) => {
    try {
      const updatedMenu = await adminUpdateMenuItem(item.id, {
        isAvailable: !item.isAvailable,
      });
      onMenuUpdated(updatedMenu);
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Could not update item availability.',
      );
    }
  };

  const handleUpdateItemPrice = async (item: MenuItem, nextPrice: number) => {
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) return;
    try {
      const updatedMenu = await adminUpdateMenuItem(item.id, {
        pricePkr: Math.round(nextPrice),
      });
      onMenuUpdated(updatedMenu);
      setActionMessage(`Updated ${item.name} price to ${formatPkr(nextPrice)}.`);
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Could not update item price.',
      );
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      const updatedMenu = await adminDeleteMenuItem(itemId);
      onMenuUpdated(updatedMenu);
      setActionMessage('Menu item removed.');
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Could not delete menu item.',
      );
    }
  };

  const handleAddDeliveryZone = () => {
    if (!newZoneName.trim()) return;
    const newZone: DeliveryZone = {
      id: `zone-${Date.now()}`,
      name: newZoneName.trim(),
      feePkr: Math.max(0, Math.round(Number(newZoneFee) || 0)),
      isAvailable: true,
      etaVerified: false,
      estimatedMinutes: newZoneEta.trim() || '35–45 mins',
      isSampleData: false,
    };
    setSettingsDraft((prev) => ({
      ...prev,
      deliveryZones: [...prev.deliveryZones, newZone],
    }));
    setNewZoneName('');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMessage(null);
    try {
      const saved = await adminUpdateSettings(settingsDraft);
      onSettingsUpdated(saved);
      setActionMessage('Café settings and Karachi delivery zones saved.');
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    }
  };

  if (checkingSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#6B5040]">
        Verifying staff session...
      </div>
    );
  }

  if (!role) {
    return (
      <section className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-[#D8C7B2] bg-[#FFFFFF] p-7 sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFE8DD] text-[#3E271C]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#261912]">
            Restaurant Staff &amp; Admin Portal
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5C4436]">
            Sign in with your authorized staff or administrator access code to manage incoming Karachi orders, menu pricing, and delivery zones.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="staff-passcode"
                className="block text-xs font-semibold uppercase tracking-wide text-[#6B5040]"
              >
                Access Code
              </label>
              <input
                id="staff-passcode"
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter staff or admin code"
                className="mt-1.5 w-full rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#261912] focus:border-[#3E271C] focus:outline-none"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs font-medium text-[#8C2F23]">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full cursor-pointer rounded-lg bg-[#3E271C] px-4 py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#261912] disabled:opacity-60"
            >
              {loggingIn ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const filteredOrders =
    statusFilter === 'All'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Portal Header */}
      <div className="flex flex-col gap-4 border-b border-[#E4D7C5] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
            Authorized Role: {role === 'admin' ? 'Administrator' : 'Kitchen & Order Staff'}
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#261912]">
            Restaurant Management Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#3E271C] hover:bg-[#EFE8DD]"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingOrders ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#8C2F23]/30 bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#8C2F23] hover:bg-[#8C2F23]/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[#E4D7C5] pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold ${
            activeTab === 'orders'
              ? 'bg-[#3E271C] text-[#FAF7F2]'
              : 'bg-[#EFE8DD] text-[#4A3528] hover:bg-[#E4D7C5]'
          }`}
        >
          Incoming Orders ({orders.length})
        </button>

        {role === 'admin' && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold ${
                activeTab === 'menu'
                  ? 'bg-[#3E271C] text-[#FAF7F2]'
                  : 'bg-[#EFE8DD] text-[#4A3528] hover:bg-[#E4D7C5]'
              }`}
            >
              Menu &amp; Prices ({menu.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold ${
                activeTab === 'settings'
                  ? 'bg-[#3E271C] text-[#FAF7F2]'
                  : 'bg-[#EFE8DD] text-[#4A3528] hover:bg-[#E4D7C5]'
              }`}
            >
              Delivery Zones &amp; Settings
            </button>
          </>
        )}
      </div>

      {actionMessage && (
        <div className="mt-4 rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] px-4 py-3 text-sm font-medium text-[#261912]">
          {actionMessage}
        </div>
      )}

      {/* TAB 1: ORDERS */}
      {activeTab === 'orders' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
                  statusFilter === st
                    ? 'bg-[#3E271C] text-[#FAF7F2]'
                    : 'bg-[#FFFFFF] border border-[#D8C7B2] text-[#4A3528] hover:bg-[#EFE8DD]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] p-10 text-center">
              <p className="font-display text-lg font-medium text-[#261912]">
                No orders in this status
              </p>
              <p className="mt-1 text-sm text-[#6B5040]">
                New customer orders placed through the storefront will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6"
                >
                  <div className="flex flex-col gap-4 border-b border-[#EFE8DD] pb-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5040]">
                        <span className="font-mono tabular-nums text-sm font-bold text-[#3E271C]">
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
                        <span className="font-semibold text-[#261912]">
                          {order.orderType === 'delivery'
                            ? 'Delivery'
                            : 'Café Pickup'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.paymentMethod}</span>
                      </div>

                      <div className="mt-2 text-sm text-[#261912]">
                        <span className="font-semibold">{order.customer.name}</span> ·{' '}
                        <span className="font-mono">{order.customer.phone}</span>
                      </div>
                      {order.orderType === 'delivery' &&
                        order.customer.deliveryAddress && (
                          <p className="mt-1 text-xs text-[#5C4436]">
                            Address: {order.customer.deliveryAddress.building},{' '}
                            {order.customer.deliveryAddress.street},{' '}
                            {order.customer.deliveryAddress.areaName}
                            {order.customer.deliveryAddress.instructions
                              ? ` (Note: ${order.customer.deliveryAddress.instructions})`
                              : ''}
                          </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(order.id, 'Confirmed')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2C5E3B] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:opacity-90"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Accept Order</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(
                                order.id,
                                'Rejected',
                                'Unable to fulfill at this time',
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8C2F23] px-3.5 py-2 text-xs font-semibold text-[#8C2F23] hover:bg-[#8C2F23]/10"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}

                      <select
                        aria-label={`Update status for order ${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#261912]"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Preparing">Preparing</option>
                        <option value="Out for Delivery">Out for Delivery</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>

                  {/* Items & Totals */}
                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-8">
                      <ul className="space-y-1 text-sm text-[#4A3528]">
                        {order.items.map((line) => (
                          <li
                            key={line.menuItemId}
                            className="flex items-center justify-between border-b border-[#FAF7F2] py-1"
                          >
                            <span>
                              <span className="font-mono tabular-nums font-semibold">
                                {line.quantity}×
                              </span>{' '}
                              {line.name}
                            </span>
                            <span className="font-mono tabular-nums text-xs font-medium">
                              {formatPkr(line.lineSubtotalPkr)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <dl className="space-y-1 rounded-lg bg-[#FAF7F2] p-3.5 text-xs lg:col-span-4">
                      <div className="flex justify-between">
                        <dt className="text-[#6B5040]">Subtotal</dt>
                        <dd className="font-mono tabular-nums">
                          {formatPkr(order.totals.subtotalPkr)}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6B5040]">Discount</dt>
                        <dd className="font-mono tabular-nums text-[#2C5E3B]">
                          -{formatPkr(order.totals.discountPkr)}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6B5040]">Delivery</dt>
                        <dd className="font-mono tabular-nums">
                          {formatPkr(order.totals.deliveryFeePkr)}
                        </dd>
                      </div>
                      <div className="flex justify-between border-t border-[#D8C7B2] pt-1.5 text-sm font-bold text-[#261912]">
                        <dt>Final Total</dt>
                        <dd className="font-mono tabular-nums">
                          {formatPkr(order.totals.finalTotalPkr)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADMIN MENU MANAGEMENT */}
      {activeTab === 'menu' && role === 'admin' && (
        <div className="mt-6 space-y-8">
          {/* Add Item Form */}
          <form
            onSubmit={handleCreateMenuItem}
            className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6"
          >
            <h2 className="font-display text-lg font-semibold text-[#261912]">
              Add Menu Item
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Item name"
                className="rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
              <select
                value={newItemCategory}
                onChange={(e) =>
                  setNewItemCategory(e.target.value as MenuCategory)
                }
                className="rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                placeholder="Price (PKR)"
                className="font-mono rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-[#4A3528]">
                <input
                  type="checkbox"
                  checked={newItemSample}
                  onChange={(e) => setNewItemSample(e.target.checked)}
                />
                <span>Mark as sample item</span>
              </label>
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                placeholder="Short culinary description"
                className="flex-1 rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#3E271C] px-5 py-2 text-sm font-semibold text-[#FAF7F2] hover:bg-[#261912]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Item</span>
              </button>
            </div>
          </form>

          {/* Menu Items Table */}
          <div className="overflow-x-auto rounded-xl border border-[#D8C7B2] bg-[#FFFFFF]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4D7C5] bg-[#FAF7F2] text-xs font-semibold text-[#6B5040]">
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price (PKR)</th>
                  <th className="px-4 py-3">Availability</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DD]">
                {menu.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 font-medium text-[#261912]">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B5040]">
                      {item.category}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        defaultValue={item.pricePkr}
                        aria-label={`Price for ${item.name}`}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== item.pricePkr) {
                            handleUpdateItemPrice(item, val);
                          }
                        }}
                        className="font-mono tabular-nums w-28 rounded border border-[#D8C7B2] bg-[#FAF7F2] px-2.5 py-1 text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleItemAvailability(item)}
                        className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold ${
                          item.isAvailable
                            ? 'bg-[#2C5E3B]/15 text-[#2C5E3B]'
                            : 'bg-[#8C2F23]/15 text-[#8C2F23]'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-[#8C2F23] hover:bg-[#8C2F23]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ADMIN SETTINGS & DELIVERY ZONES */}
      {activeTab === 'settings' && role === 'admin' && (
        <form onSubmit={handleSaveSettings} className="mt-6 space-y-6">
          <div className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6">
            <h2 className="font-display text-lg font-semibold text-[#261912]">
              Branch Details &amp; Opening Hours
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#6B5040]">
                  Branch Name
                </label>
                <input
                  type="text"
                  value={settingsDraft.branchName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, branchName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B5040]">
                  Verified Phone
                </label>
                <input
                  type="text"
                  value={settingsDraft.phone}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, phone: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B5040]">
                  Street Address (Karachi)
                </label>
                <input
                  type="text"
                  value={settingsDraft.address}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, address: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B5040]">
                  Google Maps Link
                </label>
                <input
                  type="url"
                  value={settingsDraft.googleMapsUrl}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      googleMapsUrl: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B5040]">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={settingsDraft.openingHours}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      openingHours: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm text-[#261912]">
                  <input
                    type="checkbox"
                    checked={settingsDraft.hoursVerified}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        hoursVerified: e.target.checked,
                      })
                    }
                  />
                  <span>Opening hours verified for public display</span>
                </label>
              </div>
            </div>
          </div>

          {/* Delivery Zones Manager */}
          <div className="rounded-xl border border-[#D8C7B2] bg-[#FFFFFF] p-6">
            <h2 className="font-display text-lg font-semibold text-[#261912]">
              Karachi Delivery Zones &amp; Charges
            </h2>

            <div className="mt-4 space-y-3">
              {settingsDraft.deliveryZones.map((zone, idx) => (
                <div
                  key={zone.id}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-[#EFE8DD] bg-[#FAF7F2] p-3 sm:grid-cols-12 sm:items-center"
                >
                  <input
                    type="text"
                    value={zone.name}
                    onChange={(e) => {
                      const next = [...settingsDraft.deliveryZones];
                      next[idx] = { ...zone, name: e.target.value };
                      setSettingsDraft({ ...settingsDraft, deliveryZones: next });
                    }}
                    className="rounded border border-[#D8C7B2] bg-[#FFFFFF] px-2.5 py-1.5 text-sm sm:col-span-4"
                  />
                  <input
                    type="number"
                    min={0}
                    value={zone.feePkr}
                    onChange={(e) => {
                      const next = [...settingsDraft.deliveryZones];
                      next[idx] = {
                        ...zone,
                        feePkr: Math.max(0, Number(e.target.value) || 0),
                      };
                      setSettingsDraft({ ...settingsDraft, deliveryZones: next });
                    }}
                    className="font-mono rounded border border-[#D8C7B2] bg-[#FFFFFF] px-2.5 py-1.5 text-sm sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={zone.estimatedMinutes}
                    onChange={(e) => {
                      const next = [...settingsDraft.deliveryZones];
                      next[idx] = { ...zone, estimatedMinutes: e.target.value };
                      setSettingsDraft({ ...settingsDraft, deliveryZones: next });
                    }}
                    placeholder="ETA"
                    className="rounded border border-[#D8C7B2] bg-[#FFFFFF] px-2.5 py-1.5 text-xs sm:col-span-2"
                  />
                  <label className="flex items-center gap-1.5 text-xs sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={zone.etaVerified}
                      onChange={(e) => {
                        const next = [...settingsDraft.deliveryZones];
                        next[idx] = { ...zone, etaVerified: e.target.checked };
                        setSettingsDraft({ ...settingsDraft, deliveryZones: next });
                      }}
                    />
                    <span>ETA Verified</span>
                  </label>
                  <div className="flex items-center justify-between sm:col-span-2">
                    <label className="flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={zone.isAvailable}
                        onChange={(e) => {
                          const next = [...settingsDraft.deliveryZones];
                          next[idx] = { ...zone, isAvailable: e.target.checked };
                          setSettingsDraft({ ...settingsDraft, deliveryZones: next });
                        }}
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const next = settingsDraft.deliveryZones.filter(
                          (z) => z.id !== zone.id,
                        );
                        setSettingsDraft({ ...settingsDraft, deliveryZones: next });
                      }}
                      aria-label={`Remove ${zone.name}`}
                      className="cursor-pointer text-xs text-[#8C2F23] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Zone */}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#EFE8DD] pt-4">
              <input
                type="text"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                placeholder="New Karachi area (e.g. Shahrah-e-Faisal)"
                className="flex-1 min-w-[200px] rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                value={newZoneFee}
                onChange={(e) => setNewZoneFee(e.target.value)}
                placeholder="Fee (PKR)"
                className="font-mono w-28 rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newZoneEta}
                onChange={(e) => setNewZoneEta(e.target.value)}
                placeholder="ETA"
                className="w-32 rounded-lg border border-[#D8C7B2] bg-[#FAF7F2] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleAddDeliveryZone}
                className="cursor-pointer rounded-lg border border-[#3E271C] px-4 py-2 text-xs font-semibold text-[#3E271C] hover:bg-[#3E271C] hover:text-[#FAF7F2]"
              >
                Add Zone
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#3E271C] px-6 py-3 text-sm font-semibold text-[#FAF7F2] hover:bg-[#261912]"
            >
              Save All Settings
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

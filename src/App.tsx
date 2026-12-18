import { useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutModal } from './components/CheckoutModal.tsx';
import { DigitalReceipt } from './components/DigitalReceipt.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { MenuSection } from './components/MenuSection.tsx';
import { MyOrdersView } from './components/MyOrdersView.tsx';
import { type AppView, Navbar } from './components/Navbar.tsx';
import { OffersAndLocationSection } from './components/OffersAndLocationSection.tsx';
import { StaffPortal } from './components/StaffPortal.tsx';
import {
  DEFAULT_CAFE_SETTINGS,
  DEFAULT_MENU_ITEMS,
} from './data/defaultCafeData.ts';
import {
  fetchMenu,
  fetchSettings,
  loadStoredCart,
  saveStoredCart,
} from './services/cafeApi.ts';
import type {
  CafeSettings,
  CartItem,
  MenuItem,
  OrderRecord,
} from './types/cafe.ts';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [menu, setMenu] = useState<MenuItem[]>(DEFAULT_MENU_ITEMS);
  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_CAFE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => loadStoredCart());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<OrderRecord | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchMenu(), fetchSettings()])
      .then(([menuData, settingsData]) => {
        if (!mounted) return;
        setMenu(menuData);
        setSettings(settingsData);
      })
      .finally(() => {
        if (mounted) setLoadingCatalog(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist cart to localStorage on every change
  useEffect(() => {
    saveStoredCart(cart);
  }, [cart]);

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const handleAddToCart = (item: MenuItem, quantity: number) => {
    if (!item.isAvailable) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === item.id
            ? {
                ...c,
                quantity: c.quantity + quantity,
                unitPricePkr: item.pricePkr,
                isDiscountEligible: item.isDiscountEligible,
              }
            : c,
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          category: item.category,
          unitPricePkr: item.pricePkr,
          quantity,
          imageUrl: item.imageUrl,
          isDiscountEligible: item.isDiscountEligible,
        },
      ];
    });
  };

  const handleUpdateCartQuantity = (menuItemId: string, nextQuantity: number) => {
    if (nextQuantity <= 0) {
      setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
      return;
    }
    setCart((prev) =>
      prev.map((c) =>
        c.menuItemId === menuItemId ? { ...c, quantity: nextQuantity } : c,
      ),
    );
  };

  const handleRemoveCartItem = (menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleOrderConfirmed = (order: OrderRecord) => {
    setCart([]);
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    setActiveReceipt(order);
    setActiveView('orders');
  };

  const scrollToMenu = () => {
    setActiveView('menu');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#261912]">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartItemCount={cartItemCount}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="no-print flex-1">
        {activeView === 'home' && (
          <>
            <HeroSection
              settings={settings}
              onOrderNow={scrollToMenu}
              onViewOffers={() => {
                setActiveView('offers');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
            <MenuSection
              items={menu}
              sampleDataNotice={settings.sampleDataNotice}
              onAddToCart={handleAddToCart}
              loading={loadingCatalog}
            />
            <OffersAndLocationSection
              settings={settings}
              onGoToMenu={scrollToMenu}
            />
          </>
        )}

        {activeView === 'menu' && (
          <MenuSection
            items={menu}
            sampleDataNotice={settings.sampleDataNotice}
            onAddToCart={handleAddToCart}
            loading={loadingCatalog}
          />
        )}

        {activeView === 'offers' && (
          <OffersAndLocationSection
            settings={settings}
            onGoToMenu={scrollToMenu}
          />
        )}

        {activeView === 'orders' && (
          <MyOrdersView
            onViewReceipt={(order) => setActiveReceipt(order)}
            onGoToMenu={scrollToMenu}
          />
        )}

        {activeView === 'staff' && (
          <StaffPortal
            menu={menu}
            settings={settings}
            onMenuUpdated={setMenu}
            onSettingsUpdated={setSettings}
          />
        )}
      </main>

      {/* Clean Editorial Footer */}
      <footer className="no-print border-t border-[#E4D7C5] bg-[#261912] text-[#EFE8DD]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <p className="font-display text-lg font-semibold text-[#FAF7F2]">
              {settings.restaurantName}
            </p>
            <p className="mt-1 text-xs text-[#CBB79D]">
              {settings.branchName} · {settings.address}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#CBB79D]">
            <button
              type="button"
              onClick={() => setActiveView('menu')}
              className="cursor-pointer hover:text-[#FAF7F2]"
            >
              Menu
            </button>
            <button
              type="button"
              onClick={() => setActiveView('offers')}
              className="cursor-pointer hover:text-[#FAF7F2]"
            >
              Offers &amp; Delivery
            </button>
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="cursor-pointer hover:text-[#FAF7F2]"
            >
              My Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveView('staff')}
              className="cursor-pointer hover:text-[#FAF7F2]"
            >
              Staff Portal
            </button>
          </div>
        </div>
      </footer>

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        settings={settings}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => {
          setIsCheckoutOpen(false);
          setIsCartOpen(true);
        }}
        items={cart}
        settings={settings}
        onOrderConfirmed={handleOrderConfirmed}
      />

      {/* Digital Printable Receipt */}
      {activeReceipt && (
        <DigitalReceipt
          order={activeReceipt}
          settings={settings}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}

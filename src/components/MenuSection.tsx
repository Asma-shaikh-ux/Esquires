import React, { useMemo, useState } from 'react';
import { Coffee, Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import type { MenuCategory, MenuItem } from '../types/cafe.ts';
import { formatPkr } from '../utils/calculations.ts';

interface MenuSectionProps {
  items: MenuItem[];
  sampleDataNotice: string;
  onAddToCart: (item: MenuItem, quantity: number) => void;
  loading?: boolean;
}

const CATEGORIES: Array<'All' | MenuCategory> = [
  'All',
  'Coffee',
  'Breakfast',
  'Sandwiches',
  'Desserts',
  'Beverages',
];

export const MenuSection: React.FC<MenuSectionProps> = ({
  items,
  sampleDataNotice,
  onAddToCart,
  loading = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const hasSampleItems = useMemo(
    () => items.some((item) => item.isSampleData),
    [items],
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCat && matchesSearch;
    });
  }, [items, selectedCategory, searchQuery]);

  const getQty = (id: string) => quantities[id] ?? 1;

  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(1, Math.min(20, (prev[id] ?? 1) + delta));
      return { ...prev, [id]: next };
    });
  };

  const handleAdd = (item: MenuItem) => {
    if (!item.isAvailable) return;
    const qty = getQty(item.id);
    onAddToCart(item, qty);
    setQuantities((prev) => ({ ...prev, [item.id]: 1 }));
    setRecentlyAddedId(item.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === item.id ? null : curr));
    }, 1400);
  };

  return (
    <section id="menu-section" className="py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col gap-4 border-b border-[#E4D7C5] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#7A5C49]">
              Curated Café Menu · Prices in PKR
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#261912] sm:text-3xl">
              Crafted to Order
            </h2>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5C49]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search coffee, sandwiches, desserts..."
              aria-label="Search menu items"
              className="w-full rounded-lg border border-[#D8C7B2] bg-[#FFFFFF] py-2.5 pl-10 pr-4 text-sm text-[#261912] placeholder-[#8E7462] focus:border-[#3E271C] focus:outline-none"
            />
          </div>
        </div>

        {/* Sample Data Notice */}
        {hasSampleItems && sampleDataNotice && (
          <p className="mt-4 text-xs text-[#6B5040]">
            Note: {sampleDataNotice}
          </p>
        )}

        {/* Interactive Category Filter Bar */}
        <div
          role="tablist"
          aria-label="Menu categories"
          className="mt-6 flex flex-wrap items-center gap-2"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#3E271C] text-[#FAF7F2]'
                    : 'bg-[#EFE8DD] text-[#4A3528] hover:bg-[#E4D7C5]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Menu Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-xl border border-[#E4D7C5] bg-[#EFE8DD]/60"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-10 rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] p-10 text-center">
            <p className="font-display text-lg font-medium text-[#261912]">
              No matching menu items found
            </p>
            <p className="mt-1 text-sm text-[#6B5040]">
              Try clearing your search term or switching to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 cursor-pointer rounded-lg bg-[#3E271C] px-4 py-2 text-sm font-medium text-[#FAF7F2] hover:bg-[#261912]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const qty = getQty(item.id);
              const imgFailed = imageErrors[item.id];
              const justAdded = recentlyAddedId === item.id;

              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-xl border border-[#E4D7C5] bg-[#FFFFFF] transition-transform duration-150 ${
                    item.isAvailable ? 'hover:-translate-y-0.5' : 'opacity-80'
                  }`}
                >
                  <div>
                    {/* 4:3 Image Slot with Zero-Broken-Image Fallback */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFE8DD]">
                      {!imgFailed && item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={`${item.name} — ${item.category}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageErrors((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className={`h-full w-full object-cover ${
                            !item.isAvailable ? 'grayscale' : ''
                          }`}
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#EFE8DD] to-[#D8C7B2] p-6 text-center text-[#3E271C]">
                          <Coffee className="h-8 w-8 opacity-70" aria-hidden="true" />
                          <span className="font-display mt-2 text-sm font-medium">
                            {item.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-5">
                      {/* Clean unboxed metadata */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#7A5C49]">
                        <span>
                          {item.category}
                          {item.isSampleData ? ' · Sample Menu' : ''}
                        </span>
                        {!item.isAvailable && (
                          <span className="font-semibold text-[#8C2F23]">
                            Unavailable
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-lg font-semibold text-[#261912]">
                          {item.name}
                        </h3>
                        <span className="font-mono tabular-nums text-base font-semibold text-[#3E271C] whitespace-nowrap shrink-0">
                          {formatPkr(item.pricePkr)}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#5C4436]">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer: Quantity + Add to Cart */}
                  <div className="border-t border-[#EFE8DD] px-5 py-4">
                    {item.isAvailable ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-lg border border-[#D8C7B2] bg-[#FAF7F2]">
                          <button
                            type="button"
                            onClick={() => adjustQty(item.id, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center text-[#3E271C] hover:bg-[#EFE8DD] rounded-l-lg"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="font-mono tabular-nums w-8 text-center text-sm font-medium text-[#261912]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQty(item.id, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center text-[#3E271C] hover:bg-[#EFE8DD] rounded-r-lg"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAdd(item)}
                          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            justAdded
                              ? 'bg-[#2C5E3B] text-[#FFFFFF]'
                              : 'bg-[#3E271C] text-[#FAF7F2] hover:bg-[#261912]'
                          }`}
                        >
                          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                          <span>{justAdded ? 'Added to Cart' : 'Add to Cart'}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full cursor-not-allowed rounded-lg bg-[#EFE8DD] px-4 py-2.5 text-sm font-medium text-[#8E7462]"
                      >
                        Currently Unavailable
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

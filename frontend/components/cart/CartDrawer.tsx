"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, X } from "lucide-react";

import { CartItemRow } from "@/components/cart/CartItemRow";
import { useCart } from "@/context/CartContext";
import { formatLKR } from "@/lib/format";

export function CartDrawer() {
  const router = useRouter();
  const {
    items,
    itemCount,
    subtotal,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDrawer();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  const navigateFromDrawer = (href: string) => {
    closeDrawer();
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Your Cart
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {itemCount} {itemCount === 1 ? "item" : "items"} selected · Pay at
              counter
            </p>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors cursor-pointer hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>

              <p className="mt-4 font-display text-base font-semibold text-slate-900">
                Your canteen cart is empty
              </p>

              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Browse today&apos;s meals, short eats, and drinks to start an
                order.
              </p>

              <button
                type="button"
                onClick={() => navigateFromDrawer("/")}
                className="mt-5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer hover:bg-emerald-900"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((entry) => (
                <CartItemRow
                  key={entry.menuItem.id}
                  item={entry}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeItem}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Order Total</span>
              <span className="font-mono-tabular text-lg font-bold text-slate-900">
                {formatLKR(subtotal)}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              No online payment required. Pay physically when collecting at the
              canteen.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigateFromDrawer("/cart")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 whitespace-nowrap transition-colors cursor-pointer hover:bg-slate-50"
              >
                View Cart
              </button>

              <button
                type="button"
                onClick={() => navigateFromDrawer("/checkout")}
                className="rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors cursor-pointer hover:bg-emerald-900"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

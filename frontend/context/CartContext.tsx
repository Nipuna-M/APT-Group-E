"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { CartItem, MenuItem } from "@/types";

const CART_STORAGE_KEY = "uwu_canteen_cart";

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  drawerOpen: boolean;
  addItem: (item: MenuItem, quantity?: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  removeItem: (id: number) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function isValidCartItem(entry: unknown): entry is CartItem {
  if (!entry || typeof entry !== "object") return false;
  const candidate = entry as Record<string, unknown>;
  const menuItem = candidate.menuItem as Record<string, unknown> | undefined;
  const quantity = candidate.quantity;

  if (!menuItem || typeof menuItem !== "object") return false;
  if (typeof menuItem.id !== "number" || !Number.isFinite(menuItem.id)) {
    return false;
  }
  if (typeof menuItem.name !== "string" || !menuItem.name.trim()) {
    return false;
  }
  if (typeof menuItem.price !== "number" || !Number.isFinite(menuItem.price)) {
    return false;
  }
  if (
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity <= 0
  ) {
    return false;
  }

  return true;
}

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isValidCartItem);
  } catch {
    return [];
  }
}

function writeStoredCart(items: CartItem[]): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate cart from localStorage strictly on the client after mount
  // to avoid Next.js SSR/client hydration mismatches.
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const restored = readStoredCart();
      setItems((current) => (current.length > 0 ? current : restored));
      setHydrated(true);
    });

    const handleStorage = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) {
        setItems(readStoredCart());
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Persist cart changes to localStorage only after client hydration completes.
  useEffect(() => {
    if (!hydrated) return;
    writeStoredCart(items);
  }, [items, hydrated]);

  const addItem = useCallback((item: MenuItem, quantity = 1) => {
    if (!item.is_available || !item.is_active) return;

    const safeQty = Math.max(1, Math.floor(quantity));

    setItems((prev) => {
      const existing = prev.find((entry) => entry.menuItem.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.menuItem.id === item.id
            ? { ...entry, menuItem: item, quantity: entry.quantity + safeQty }
            : entry
        );
      }
      return [...prev, { menuItem: item, quantity: safeQty }];
    });
  }, []);

  const updateQuantity = useCallback((id: number, quantity: number) => {
    const nextQty = Math.floor(quantity);

    setItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((entry) => entry.menuItem.id !== id);
      }
      return prev.map((entry) =>
        entry.menuItem.id === id ? { ...entry, quantity: nextQty } : entry
      );
    });
  }, []);

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((entry) => entry.menuItem.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((total, entry) => total + entry.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, entry) => total + entry.menuItem.price * entry.quantity,
        0
      ),
    [items]
  );

  const value = useMemo<CartContextType>(
    () => ({
      items,
      itemCount,
      subtotal,
      drawerOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
    }),
    [
      items,
      itemCount,
      subtotal,
      drawerOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      openDrawer,
      closeDrawer,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}

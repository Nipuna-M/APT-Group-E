
"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import type { MenuItem } from "@/types";

interface CartContextType {
  items: [];
  itemCount: number;
  subtotal: number;
  drawerOpen: boolean;
  addItem: (item: MenuItem) => void;
  updateQuantity: (id: number, quantity: number) => void;
  removeItem: (id: number) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const value: CartContextType = {
    items: [],
    itemCount: 0,
    subtotal: 0,
    drawerOpen: false,
    addItem: () => {},
    updateQuantity: () => {},
    removeItem: () => {},
    clearCart: () => {},
    openDrawer: () => {},
    closeDrawer: () => {},
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}

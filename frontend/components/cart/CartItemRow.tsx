"use client";

import { useState } from "react";
import {
  Coffee,
  Cookie,
  IceCreamCone,
  Minus,
  Plus,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";

import { formatLKR } from "@/lib/format";
import type { CartItem, MenuCategory } from "@/types";

interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (id: number, quantity: number) => void;
  onRemove: (id: number) => void;
}

const CATEGORY_VISUALS: Record<
  MenuCategory,
  { bg: string; iconColor: string; Icon: typeof UtensilsCrossed }
> = {
  Meals: {
    bg: "bg-emerald-50",
    iconColor: "text-emerald-700",
    Icon: UtensilsCrossed,
  },
  Snacks: {
    bg: "bg-amber-50",
    iconColor: "text-amber-700",
    Icon: Cookie,
  },
  Beverages: {
    bg: "bg-sky-50",
    iconColor: "text-sky-700",
    Icon: Coffee,
  },
  Desserts: {
    bg: "bg-rose-50",
    iconColor: "text-rose-700",
    Icon: IceCreamCone,
  },
};

export function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
}: CartItemRowProps) {
  const { menuItem, quantity } = item;
  const [imageFailed, setImageFailed] = useState(false);

  const visual =
    CATEGORY_VISUALS[menuItem.category] ?? CATEGORY_VISUALS.Meals;
  const FallbackIcon = visual.Icon;
  const showImage = Boolean(menuItem.image) && !imageFailed;

  return (
    <li className="flex gap-4 py-4 first:pt-0">
      <div
        className={`relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 ${
          showImage ? "bg-slate-100" : visual.bg
        }`}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={menuItem.image}
            alt={menuItem.name}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <FallbackIcon
            className={`h-5 w-5 ${visual.iconColor}`}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {menuItem.name}
            </p>
            <p className="mt-0.5 font-mono-tabular text-xs text-slate-500">
              {formatLKR(menuItem.price)} each
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRemove(menuItem.id)}
            aria-label={`Remove ${menuItem.name}`}
            className="rounded p-1 text-slate-400 transition-colors cursor-pointer hover:bg-slate-100 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center rounded-md border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => onUpdateQuantity(menuItem.id, quantity - 1)}
              aria-label={`Decrease quantity of ${menuItem.name}`}
              className="flex h-7 w-7 items-center justify-center text-slate-600 transition-colors cursor-pointer hover:bg-slate-50 hover:text-slate-900"
            >
              <Minus className="h-3 w-3" aria-hidden="true" />
            </button>

            <span className="min-w-7 text-center font-mono-tabular text-xs font-semibold text-slate-900">
              {quantity}
            </span>

            <button
              type="button"
              onClick={() => onUpdateQuantity(menuItem.id, quantity + 1)}
              aria-label={`Increase quantity of ${menuItem.name}`}
              className="flex h-7 w-7 items-center justify-center text-slate-600 transition-colors cursor-pointer hover:bg-slate-50 hover:text-slate-900"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <span className="font-mono-tabular text-sm font-semibold text-slate-900 whitespace-nowrap">
            {formatLKR(menuItem.price * quantity)}
          </span>
        </div>
      </div>
    </li>
  );
}

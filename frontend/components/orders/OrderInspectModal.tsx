"use client";

import { AlertCircle, MessageSquareText, UserRound } from "lucide-react";

import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/StatusBadge";
import { OrderProgressBar } from "@/components/orders/OrderProgressBar";
import { StatusActionButtons } from "@/components/orders/StatusActionButtons";
import {
  formatDateTime,
  formatLKR,
  formatOrderNumber,
  formatRelativeTime,
} from "@/lib/format";
import type { Order, OrderStatus } from "@/types";

interface OrderInspectModalProps {
  order: Order | null;
  onClose: () => void;
  onTransition: (orderId: number, nextStatus: OrderStatus) => void | Promise<void>;
  updatingStatus?: OrderStatus | null;
  actionError?: string | null;
}

export function OrderInspectModal({
  order,
  onClose,
  onTransition,
  updatingStatus = null,
  actionError = null,
}: OrderInspectModalProps) {
  return (
    <Modal
      open={order !== null}
      onClose={onClose}
      title={order ? `Order ${formatOrderNumber(order.id)}` : "Order Details"}
      subtitle={
        order
          ? `Placed ${formatDateTime(order.created_at)} (${formatRelativeTime(order.created_at)})`
          : undefined
      }
      maxWidth="lg"
    >
      {order && (
        <div className="space-y-5">
          {/* Customer & Status Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {order.customer_name || order.customer_username}
                </p>
                <p className="font-mono-tabular text-xs text-slate-500">
                  @{order.customer_username}
                </p>
              </div>
            </div>

            <StatusBadge status={order.status} />
          </div>

          {/* Lifecycle Progress */}
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <OrderProgressBar status={order.status} />
          </div>

          {/* Kitchen Preparation Notes */}
          {order.notes?.trim() && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
              <MessageSquareText
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Kitchen Preparation Notes
                </p>
                <p className="mt-0.5 text-sm text-amber-950">
                  &ldquo;{order.notes.trim()}&rdquo;
                </p>
              </div>
            </div>
          )}

          {/* Ordered Items Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Ordered Items ({order.items.reduce((sum, i) => sum + i.quantity, 0)})
            </div>

            <ul className="divide-y divide-slate-100 bg-white px-4">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {item.quantity}×
                      </span>
                      <span className="font-medium text-slate-900">
                        {item.menu_item_name}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.menu_item_category}
                      </span>
                    </div>
                    <p className="font-mono-tabular mt-0.5 text-xs text-slate-500">
                      {formatLKR(item.unit_price)} each
                    </p>
                  </div>

                  <span className="font-mono-tabular shrink-0 font-semibold text-slate-900">
                    {formatLKR(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Order Total
                </p>
                <p className="text-xs text-slate-500">
                  Pay physically at canteen counter
                </p>
              </div>
              <span className="font-mono-tabular text-lg font-bold text-slate-900">
                {formatLKR(order.total_amount)}
              </span>
            </div>
          </div>

          {/* Inline Action Error */}
          {actionError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              <AlertCircle
                className="h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{actionError}</span>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <StatusActionButtons
              status={order.status}
              onTransition={(nextStatus) => onTransition(order.id, nextStatus)}
              updatingStatus={updatingStatus}
              size="md"
            />

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

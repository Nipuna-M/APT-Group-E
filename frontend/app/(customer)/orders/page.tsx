"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  LockKeyhole,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";

import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/StatusBadge";
import { OrderProgressBar } from "@/components/orders/OrderProgressBar";
import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";
import {
  formatDateTime,
  formatLKR,
  formatOrderNumber,
} from "@/lib/format";
import type { Order, OrderStatus } from "@/types";

const POLL_INTERVAL_MS = 10_000;
const TERMINAL_STATUSES = new Set<OrderStatus>(["Completed", "Rejected"]);

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function OrdersSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading orders">
      {[1, 2].map((card) => (
        <div
          key={card}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-5 w-24 rounded bg-slate-200" />
              <div className="h-4 w-28 rounded bg-slate-100" />
            </div>
            <div className="flex items-center gap-3">
              <div className="h-5 w-24 rounded bg-slate-200" />
              <div className="h-7 w-24 rounded-md bg-slate-100" />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((step) => (
              <div key={step}>
                <div className="h-1.5 rounded-full bg-slate-200" />
                <div className="mt-2 h-3 w-16 rounded bg-slate-100" />
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
            <div className="flex justify-between">
              <div className="h-4 w-44 rounded bg-slate-100" />
              <div className="h-4 w-20 rounded bg-slate-100" />
            </div>
            <div className="flex justify-between">
              <div className="h-4 w-36 rounded bg-slate-100" />
              <div className="h-4 w-20 rounded bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MyOrdersPage() {
  const { user, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  const isMountedRef = useRef(true);
  const isFetchingRef = useRef(false);
  const userId = user?.id ?? null;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadOrders = useCallback(async (targetUserId: number) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      const response = await api.getMyOrders();
      if (!isMountedRef.current) return;

      const list = Array.isArray(response?.results) ? response.results : [];
      setOrders(list);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      if (!isMountedRef.current) return;

      if (err instanceof ApiError && err.status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your orders right now."
        );
      }
    } finally {
      isFetchingRef.current = false;
      if (isMountedRef.current) {
        setLoadedUserId(targetUserId);
      }
    }
  }, []);

  const handleManualRefresh = useCallback(async () => {
    if (userId === null || isFetchingRef.current) return;
    setRefreshing(true);
    try {
      await loadOrders(userId);
    } finally {
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [userId, loadOrders]);

  useEffect(() => {
    if (authLoading || userId === null) return;

    async function loadInitialOrders() {
      await loadOrders(userId as number);
    }

    void loadInitialOrders();
  }, [authLoading, userId, loadOrders]);

  const loading = userId !== null && loadedUserId !== userId;
  const visibleOrders = userId !== null && loadedUserId === userId ? orders : [];

  const hasActiveOrders = visibleOrders.some(
    (order) => !TERMINAL_STATUSES.has(order.status)
  );

  useEffect(() => {
    if (authLoading || userId === null) return;
    if (visibleOrders.length > 0 && !hasActiveOrders) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadOrders(userId);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadOrders(userId);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [authLoading, userId, visibleOrders.length, hasActiveOrders, loadOrders]);

  if (authLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded bg-slate-100" />
        </div>
        <OrdersSkeleton />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <LockKeyhole className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign in to view your orders
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Track live kitchen status updates and view receipts for your campus
            canteen orders.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
            >
              Sign In
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            My Orders
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Status refreshes automatically every 10 seconds as canteen staff
            prepare your order.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {lastUpdated && (
            <span className="font-mono-tabular text-xs text-slate-400">
              Updated {formatClockTime(lastUpdated)}
            </span>
          )}

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Orders Content */}
      {loading ? (
        <OrdersSkeleton />
      ) : visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            No orders yet
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
            Once you place a food order from the canteen menu, you can follow
            every kitchen update live right here.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Browse Canteen Menu
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleOrders.map((order) => (
            <article
              key={order.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-tabular text-base font-bold text-slate-900">
                    {formatOrderNumber(order.id)}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <time
                    dateTime={order.created_at}
                    className="text-xs text-slate-500"
                  >
                    {formatDateTime(order.created_at)}
                  </time>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-base font-bold text-slate-900">
                    {formatLKR(order.total_amount)}
                  </span>
                  <StatusBadge status={order.status} />
                </div>
              </div>

              {/* 5-Step Progress Bar */}
              <div className="px-5 pt-5 pb-3 sm:px-6">
                <OrderProgressBar status={order.status} />
              </div>

              {/* Itemized Food Rows */}
              <ul className="divide-y divide-slate-100 px-5 sm:px-6">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-tabular mr-2 font-semibold text-slate-900">
                        {item.quantity}×
                      </span>
                      <span className="text-slate-700">
                        {item.menu_item_name}
                      </span>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-sm text-slate-600">
                      {formatLKR(item.subtotal)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Card Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/40 px-5 py-3.5 sm:px-6">
                <p className="text-xs text-slate-500">
                  {order.notes?.trim() ? (
                    <>Note: &ldquo;{order.notes.trim()}&rdquo;</>
                  ) : (
                    <span className="text-slate-400">
                      Pay physically at the canteen counter upon collection
                    </span>
                  )}
                </p>

                <button
                  type="button"
                  onClick={() => setReceiptOrder(order)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800 cursor-pointer"
                >
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Receipt</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Receipt Preview Modal */}
      <Modal
        open={receiptOrder !== null}
        onClose={() => setReceiptOrder(null)}
        title={
          receiptOrder
            ? `Order Receipt ${formatOrderNumber(receiptOrder.id)}`
            : "Order Receipt"
        }
        subtitle={
          receiptOrder
            ? `Placed on ${formatDateTime(receiptOrder.created_at)}`
            : undefined
        }
        maxWidth="md"
      >
        {receiptOrder && (
          <div className="space-y-5">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-xs text-slate-500">Customer</p>
                <p className="text-sm font-semibold text-slate-900">
                  {receiptOrder.customer_name || receiptOrder.customer_username}
                </p>
              </div>
              <StatusBadge status={receiptOrder.status} />
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
              {receiptOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {item.quantity}× {item.menu_item_name}
                    </p>
                    <p className="font-mono-tabular text-xs text-slate-500">
                      {formatLKR(item.unit_price)} each
                    </p>
                  </div>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {formatLKR(item.subtotal)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between py-3.5">
                <span className="text-sm font-semibold text-slate-700">
                  Total (Pay at Counter)
                </span>
                <span className="font-mono-tabular text-base font-bold text-slate-900">
                  {formatLKR(receiptOrder.total_amount)}
                </span>
              </div>
            </div>

            {receiptOrder.notes?.trim() && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">
                  Kitchen Notes:{" "}
                </span>
                {receiptOrder.notes.trim()}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <Link
                href={`/orders/${receiptOrder.id}/confirmation`}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Open full confirmation page →
              </Link>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

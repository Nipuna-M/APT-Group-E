"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Eye,
  LockKeyhole,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";

import { StatusBadge } from "@/components/StatusBadge";
import { OrderInspectModal } from "@/components/orders/OrderInspectModal";
import { StatusActionButtons } from "@/components/orders/StatusActionButtons";
import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";
import {
  formatDateTime,
  formatLKR,
  formatOrderNumber,
  formatRelativeTime,
} from "@/lib/format";
import type { Order, OrderStatus } from "@/types";

type StatusFilter = "All" | OrderStatus;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "All", label: "All Orders" },
  { value: "Pending", label: "Pending" },
  { value: "Accepted", label: "Accepted" },
  { value: "Preparing", label: "Preparing" },
  { value: "Ready for Collection", label: "Ready" },
  { value: "Completed", label: "Completed" },
  { value: "Rejected", label: "Rejected" },
];

const POLL_INTERVAL_MS = 10_000;
const SEARCH_DEBOUNCE_MS = 300;

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function summarizeItems(order: Order): string {
  if (!order.items.length) return "No items";
  const preview = order.items
    .slice(0, 2)
    .map((item) => `${item.quantity}× ${item.menu_item_name}`)
    .join(", ");
  const remaining = order.items.length - 2;
  return remaining > 0 ? `${preview} +${remaining} more` : preview;
}

function QueueSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
      aria-busy="true"
      aria-label="Loading staff order queue"
    >
      <div className="divide-y divide-slate-100">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex animate-pulse flex-wrap items-center justify-between gap-4 px-5 py-4"
          >
            <div className="space-y-2">
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="h-3 w-40 rounded bg-slate-100" />
            </div>
            <div className="h-4 w-48 rounded bg-slate-100" />
            <div className="flex items-center gap-3">
              <div className="h-6 w-20 rounded-md bg-slate-100" />
              <div className="h-8 w-24 rounded-lg bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StaffOrdersPage() {
  const { user, loading: authLoading } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [updatingByOrder, setUpdatingByOrder] = useState<
    Record<number, OrderStatus | undefined>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const isStaff = Boolean(user?.is_staff);
  const userId = user?.id ?? null;
  const currentQueryKey = isStaff
    ? `${userId}|${statusFilter}|${debouncedSearch}`
    : null;

  const loadOrders = useCallback(
    async (
      queryKey: string,
      status: StatusFilter,
      search: string
    ) => {
      const seq = ++requestSeqRef.current;

      try {
        const response = await api.getStaffOrders({
          status: status === "All" ? undefined : status,
          search: search || undefined,
        });

        if (!isMountedRef.current || seq !== requestSeqRef.current) return;

        const list = Array.isArray(response?.results) ? response.results : [];
        setOrders(list);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        if (!isMountedRef.current || seq !== requestSeqRef.current) return;

        if (err instanceof ApiError && err.status === 401) {
          setError("Your session has expired. Please sign in again.");
        } else if (err instanceof ApiError && err.status === 403) {
          setError("You do not have permission to access the staff queue.");
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load the staff order queue."
          );
        }
      } finally {
        if (isMountedRef.current && seq === requestSeqRef.current) {
          setLoadedKey(queryKey);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (authLoading || !currentQueryKey) return;

    async function fetchInitial() {
      await loadOrders(currentQueryKey as string, statusFilter, debouncedSearch);
    }

    void fetchInitial();
  }, [authLoading, currentQueryKey, statusFilter, debouncedSearch, loadOrders]);

  useEffect(() => {
    if (authLoading || !currentQueryKey) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadOrders(currentQueryKey, statusFilter, debouncedSearch);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadOrders(currentQueryKey, statusFilter, debouncedSearch);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [authLoading, currentQueryKey, statusFilter, debouncedSearch, loadOrders]);

  const handleManualRefresh = useCallback(async () => {
    if (!currentQueryKey) return;
    setRefreshing(true);
    try {
      await loadOrders(currentQueryKey, statusFilter, debouncedSearch);
    } finally {
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [currentQueryKey, statusFilter, debouncedSearch, loadOrders]);

  const handleStatusTransition = useCallback(
    async (orderId: number, nextStatus: OrderStatus) => {
      setActionError(null);
      setUpdatingByOrder((prev) => ({ ...prev, [orderId]: nextStatus }));

      try {
        const updated = await api.updateOrderStatus(orderId, nextStatus);
        if (!isMountedRef.current) return;

        setOrders((prev) => {
          const nextList = prev.map((item) =>
            item.id === updated.id ? updated : item
          );
          if (statusFilter !== "All" && updated.status !== statusFilter) {
            return nextList.filter((item) => item.id !== updated.id);
          }
          return nextList;
        });

        setLastUpdated(new Date());
        setFeedback(
          `${formatOrderNumber(updated.id)} updated to "${updated.status}".`
        );
      } catch (err) {
        if (!isMountedRef.current) return;

        setActionError(
          err instanceof Error
            ? err.message
            : `Failed to update ${formatOrderNumber(orderId)}.`
        );
      } finally {
        if (isMountedRef.current) {
          setUpdatingByOrder((prev) => {
            const copy = { ...prev };
            delete copy[orderId];
            return copy;
          });
        }
      }
    },
    [statusFilter]
  );

  const loading = currentQueryKey !== null && loadedKey !== currentQueryKey;
  const selectedOrder =
    selectedOrderId !== null
      ? orders.find((item) => item.id === selectedOrderId) ?? null
      : null;

  if (authLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded bg-slate-100" />
        </div>
        <QueueSkeleton />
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
            Staff Sign-In Required
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign in with a canteen staff account to manage incoming orders and
            update preparation statuses.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            Sign In
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  if (!user.is_staff) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Staff Access Only
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            The kitchen order queue is restricted to canteen staff accounts. You
            can track your own orders from My Orders.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/orders"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Go to My Orders
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Browse Menu
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Manage Orders
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Review incoming canteen orders, inspect kitchen notes, and advance
            order preparation status. Auto-refreshes every 10 seconds.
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

      {/* Filters & Search Toolbar */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div
          role="tablist"
          aria-label="Filter orders by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(tab.value);
                  setActionError(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by order # or customer name..."
              aria-label="Search orders by order number or customer name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {!loading && (
            <p className="font-mono-tabular text-xs text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-900">
                {orders.length}
              </span>{" "}
              {orders.length === 1 ? "order" : "orders"}
            </p>
          )}
        </div>
      </div>

      {/* Feedback & Error Banners */}
      {feedback && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle
              className="h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{actionError || error}</span>
          </div>
          <div className="flex items-center gap-2">
            {error && (
              <button
                type="button"
                onClick={() => void handleManualRefresh()}
                className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                Try Again
              </button>
            )}
            {actionError && (
              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Dismiss error"
                className="text-red-700 hover:text-red-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Queue Content */}
      {loading ? (
        <QueueSkeleton />
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            No matching orders
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
            {debouncedSearch || statusFilter !== "All"
              ? "Try switching to another status tab or clearing your search query."
              : "Incoming customer orders will appear here automatically."}
          </p>
          {(debouncedSearch || statusFilter !== "All") && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("All");
                setSearchInput("");
              }}
              className="mt-5 inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Management Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Items</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => {
                    const updatingStatus = updatingByOrder[order.id] ?? null;

                    return (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-slate-50/60"
                      >
                        <td className="px-5 py-4 align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setSelectedOrderId(order.id);
                            }}
                            className="font-mono-tabular text-sm font-bold text-slate-900 hover:text-emerald-700 cursor-pointer"
                          >
                            {formatOrderNumber(order.id)}
                          </button>
                          <p
                            className="mt-0.5 text-xs text-slate-400"
                            title={formatDateTime(order.created_at)}
                          >
                            {formatRelativeTime(order.created_at)}
                          </p>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <p className="font-medium text-slate-900">
                            {order.customer_name || order.customer_username}
                          </p>
                          <p className="font-mono-tabular text-xs text-slate-400">
                            @{order.customer_username}
                          </p>
                        </td>

                        <td className="max-w-xs px-4 py-4 align-top">
                          <p className="text-sm text-slate-700">
                            {summarizeItems(order)}
                          </p>
                          {order.notes?.trim() && (
                            <span className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              <MessageSquareText
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              <span>Kitchen note</span>
                            </span>
                          )}
                        </td>

                        <td className="font-mono-tabular px-4 py-4 align-top text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatLKR(order.total_amount)}
                        </td>

                        <td className="px-4 py-4 align-top">
                          <StatusBadge status={order.status} compact />
                        </td>

                        <td className="px-5 py-4 align-top">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                setSelectedOrderId(order.id);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Inspect</span>
                            </button>

                            <StatusActionButtons
                              status={order.status}
                              onTransition={(nextStatus) =>
                                handleStatusTransition(order.id, nextStatus)
                              }
                              updatingStatus={updatingStatus}
                              size="sm"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Queue Cards */}
          <div className="space-y-4 md:hidden">
            {orders.map((order) => {
              const updatingStatus = updatingByOrder[order.id] ?? null;

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <p className="font-mono-tabular text-sm font-bold text-slate-900">
                        {formatOrderNumber(order.id)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {order.customer_name || order.customer_username} ·{" "}
                        {formatRelativeTime(order.created_at)}
                      </p>
                    </div>
                    <StatusBadge status={order.status} compact />
                  </div>

                  <div className="py-3">
                    <p className="text-sm text-slate-700">
                      {summarizeItems(order)}
                    </p>
                    {order.notes?.trim() && (
                      <p className="mt-1.5 text-xs text-amber-800">
                        Note: &ldquo;{order.notes.trim()}&rdquo;
                      </p>
                    )}
                    <p className="font-mono-tabular mt-2 text-sm font-bold text-slate-900">
                      {formatLKR(order.total_amount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setSelectedOrderId(order.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>

                    <StatusActionButtons
                      status={order.status}
                      onTransition={(nextStatus) =>
                        handleStatusTransition(order.id, nextStatus)
                      }
                      updatingStatus={updatingStatus}
                      size="sm"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Order Inspection Modal */}
      <OrderInspectModal
        order={selectedOrder}
        onClose={() => {
          setSelectedOrderId(null);
          setActionError(null);
        }}
        onTransition={handleStatusTransition}
        updatingStatus={
          selectedOrder ? updatingByOrder[selectedOrder.id] ?? null : null
        }
        actionError={selectedOrder ? actionError : null}
      />
    </section>
  );
}

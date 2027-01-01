"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  ClipboardList,
  Clock,
  Flame,
  Info,
  LockKeyhole,
  MessageSquareText,
  RefreshCw,
  ShieldAlert,
  UtensilsCrossed,
} from "lucide-react";

import { StatusBadge } from "@/components/StatusBadge";
import { KpiCard } from "@/components/staff-menu/KpiCard";
import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";
import {
  formatDateTime,
  formatLKR,
  formatOrderNumber,
  formatRelativeTime,
} from "@/lib/format";
import type {
  DashboardSummary,
  MenuCategory,
  Order,
  OrderItem,
  OrderStatus,
} from "@/types";

const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "Accepted",
  "Preparing",
  "Ready for Collection",
  "Completed",
  "Rejected",
];

const STATUS_BAR_COLORS: Record<OrderStatus, string> = {
  Pending: "bg-amber-500",
  Accepted: "bg-slate-500",
  Preparing: "bg-sky-500",
  "Ready for Collection": "bg-emerald-600",
  Completed: "bg-slate-400",
  Rejected: "bg-red-500",
};

const VALID_STATUSES = new Set<OrderStatus>(ORDER_STATUSES);

function toNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toOrderStatus(value: unknown): OrderStatus {
  if (typeof value === "string" && VALID_STATUSES.has(value as OrderStatus)) {
    return value as OrderStatus;
  }
  return "Pending";
}

function normalizeOrderItem(raw: unknown, index: number): OrderItem {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const quantity = Math.max(0, Math.floor(toNumber(record.quantity)));
  const unitPrice = toNumber(record.unit_price);
  const rawSubtotal = record.subtotal;
  const subtotal =
    rawSubtotal !== undefined && rawSubtotal !== null
      ? toNumber(rawSubtotal)
      : quantity * unitPrice;

  return {
    id: toNumber(record.id) || index + 1,
    menu_item: toNumber(record.menu_item),
    menu_item_name:
      typeof record.menu_item_name === "string"
        ? record.menu_item_name
        : "Menu Item",
    menu_item_category: (typeof record.menu_item_category === "string"
      ? record.menu_item_category
      : "Meals") as MenuCategory,
    quantity,
    unit_price: unitPrice,
    subtotal,
  };
}

function normalizeOrder(raw: unknown, index: number): Order {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const itemsRaw = Array.isArray(record.items) ? record.items : [];

  return {
    id: toNumber(record.id) || index + 1,
    customer: toNumber(record.customer),
    customer_username:
      typeof record.customer_username === "string"
        ? record.customer_username
        : "student",
    customer_name:
      typeof record.customer_name === "string" ? record.customer_name : "",
    created_at:
      typeof record.created_at === "string"
        ? record.created_at
        : new Date().toISOString(),
    status: toOrderStatus(record.status),
    total_amount: toNumber(record.total_amount),
    notes: typeof record.notes === "string" ? record.notes : "",
    items: itemsRaw.map((item, idx) => normalizeOrderItem(item, idx)),
  };
}

function normalizeDashboardSummary(raw: unknown): DashboardSummary {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const rawCounts = (
    record.statusCounts && typeof record.statusCounts === "object"
      ? record.statusCounts
      : {}
  ) as Record<string, unknown>;

  const statusCounts: Record<OrderStatus, number> = {
    Pending: toNumber(rawCounts.Pending),
    Accepted: toNumber(rawCounts.Accepted),
    Preparing: toNumber(rawCounts.Preparing),
    "Ready for Collection": toNumber(rawCounts["Ready for Collection"]),
    Completed: toNumber(rawCounts.Completed),
    Rejected: toNumber(rawCounts.Rejected),
  };

  const recentRaw = Array.isArray(record.recentOrders)
    ? record.recentOrders
    : [];

  return {
    statusCounts,
    todayOrderCount: toNumber(record.todayOrderCount),
    todayTotalRevenue: toNumber(record.todayTotalRevenue),
    totalOrders: toNumber(record.totalOrders),
    activeMenuCount: toNumber(record.activeMenuCount),
    availableMenuCount: toNumber(record.availableMenuCount),
    soldOutMenuCount: toNumber(record.soldOutMenuCount),
    recentOrders: recentRaw.map((order, idx) => normalizeOrder(order, idx)),
  };
}

function buildPreviewSummary(): DashboardSummary {
  const now = Date.now();
  const minutesAgo = (minutes: number) =>
    new Date(now - minutes * 60_000).toISOString();

  return {
    statusCounts: {
      Pending: 4,
      Accepted: 2,
      Preparing: 3,
      "Ready for Collection": 2,
      Completed: 18,
      Rejected: 1,
    },
    todayOrderCount: 29,
    todayTotalRevenue: 14650,
    totalOrders: 30,
    activeMenuCount: 16,
    availableMenuCount: 13,
    soldOutMenuCount: 3,
    recentOrders: [
      {
        id: 1042,
        customer: 12,
        customer_username: "cst21014",
        customer_name: "Nadeesha Perera",
        created_at: minutesAgo(4),
        status: "Pending",
        total_amount: 650,
        notes: "Less spicy please",
        items: [
          {
            id: 1,
            menu_item: 1,
            menu_item_name: "Rice and Curry",
            menu_item_category: "Meals",
            quantity: 2,
            unit_price: 250,
            subtotal: 500,
          },
          {
            id: 2,
            menu_item: 4,
            menu_item_name: "Plain Tea",
            menu_item_category: "Beverages",
            quantity: 1,
            unit_price: 150,
            subtotal: 150,
          },
        ],
      },
      {
        id: 1041,
        customer: 15,
        customer_username: "ans21008",
        customer_name: "Kasun Silva",
        created_at: minutesAgo(14),
        status: "Preparing",
        total_amount: 480,
        notes: "",
        items: [
          {
            id: 3,
            menu_item: 2,
            menu_item_name: "Fried Rice",
            menu_item_category: "Meals",
            quantity: 1,
            unit_price: 400,
            subtotal: 400,
          },
          {
            id: 4,
            menu_item: 3,
            menu_item_name: "Fish Bun",
            menu_item_category: "Snacks",
            quantity: 1,
            unit_price: 80,
            subtotal: 80,
          },
        ],
      },
      {
        id: 1040,
        customer: 19,
        customer_username: "iit22031",
        customer_name: "Tharushi Fernando",
        created_at: minutesAgo(26),
        status: "Ready for Collection",
        total_amount: 240,
        notes: "",
        items: [
          {
            id: 5,
            menu_item: 5,
            menu_item_name: "Watalappan",
            menu_item_category: "Desserts",
            quantity: 2,
            unit_price: 120,
            subtotal: 240,
          },
        ],
      },
      {
        id: 1039,
        customer: 22,
        customer_username: "sct20042",
        customer_name: "Dilshan Jayasinghe",
        created_at: minutesAgo(51),
        status: "Completed",
        total_amount: 400,
        notes: "No cutlery needed",
        items: [
          {
            id: 6,
            menu_item: 2,
            menu_item_name: "Fried Rice",
            menu_item_category: "Meals",
            quantity: 1,
            unit_price: 400,
            subtotal: 400,
          },
        ],
      },
    ],
  };
}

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

function DashboardSkeleton() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="Loading staff dashboard"
    >
      {/* KPI Cards Skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <div
            key={card}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="h-9 w-9 rounded-lg bg-slate-100" />
            </div>
            <div className="mt-5 h-7 w-28 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      {/* Breakdown Skeleton */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="mt-5 space-y-4">
            {[1, 2, 3, 4, 5, 6].map((row) => (
              <div key={row} className="space-y-2">
                <div className="flex justify-between">
                  <div className="h-5 w-28 rounded bg-slate-100" />
                  <div className="h-4 w-10 rounded bg-slate-200" />
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        </div>

        <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="h-5 w-36 rounded bg-slate-200" />
          <div className="mt-5 h-3 w-full rounded-full bg-slate-100" />
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="flex justify-between">
                <div className="h-4 w-24 rounded bg-slate-100" />
                <div className="h-4 w-10 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Skeleton */}
      <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="h-5 w-36 rounded bg-slate-200" />
        </div>
        <div className="divide-y divide-slate-100">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
            >
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-slate-200" />
                <div className="h-3 w-36 rounded bg-slate-100" />
              </div>
              <div className="h-4 w-44 rounded bg-slate-100" />
              <div className="h-6 w-20 rounded-md bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function StaffDashboardPage() {
  const { user, loading: authLoading } = useAuth();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewReason, setPreviewReason] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isStaff = Boolean(user?.is_staff);
  const userId = isStaff ? user?.id ?? null : null;

  const loadDashboard = useCallback(async (targetUserId: number) => {
    const seq = ++requestSeqRef.current;

    try {
      const response = await api.getStaffDashboard();
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;

      setSummary(normalizeDashboardSummary(response));
      setError(null);
      setPreviewReason(null);
      setLastUpdated(new Date());
    } catch (err) {
      if (!isMountedRef.current || seq !== requestSeqRef.current) return;

      if (err instanceof ApiError && err.status === 401) {
        setPreviewReason(null);
        setError("Your session has expired. Please sign in again.");
      } else if (err instanceof ApiError && err.status === 403) {
        setPreviewReason(null);
        setError("You do not have permission to view the staff dashboard.");
      } else if (err instanceof ApiError && err.status === 404) {
        setSummary(buildPreviewSummary());
        setError(null);
        setPreviewReason(
          "Live endpoint /api/staff/dashboard/ returned 404. Showing clearly labeled sample preview data until the backend route is implemented."
        );
        setLastUpdated(new Date());
      } else if (!(err instanceof ApiError)) {
        setSummary(buildPreviewSummary());
        setError(null);
        setPreviewReason(
          "Backend API is currently unreachable. Showing clearly labeled sample preview data for local UI review."
        );
        setLastUpdated(new Date());
      } else {
        setPreviewReason(null);
        setError(
          err.message || "Unable to load staff dashboard metrics right now."
        );
      }
    } finally {
      if (isMountedRef.current && seq === requestSeqRef.current) {
        setLoadedUserId(targetUserId);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || userId === null) return;

    async function fetchInitial() {
      await loadDashboard(userId as number);
    }

    void fetchInitial();
  }, [authLoading, userId, loadDashboard]);

  const handleManualRefresh = useCallback(async () => {
    if (userId === null) return;
    setRefreshing(true);
    try {
      await loadDashboard(userId);
    } finally {
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [userId, loadDashboard]);

  const loading = userId !== null && loadedUserId !== userId;

  if (authLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="h-8 w-52 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded bg-slate-100" />
        </div>
        <DashboardSkeleton />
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
            Sign in with a canteen staff account to view live order counts,
            daily totals, and menu availability.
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
            The staff dashboard is restricted to canteen staff accounts. You can
            browse the menu or track your own orders instead.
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

  const counts = summary?.statusCounts ?? {
    Pending: 0,
    Accepted: 0,
    Preparing: 0,
    "Ready for Collection": 0,
    Completed: 0,
    Rejected: 0,
  };

  const inKitchenCount = counts.Accepted + counts.Preparing;
  const totalStatusSum = ORDER_STATUSES.reduce(
    (sum, status) => sum + (counts[status] ?? 0),
    0
  );
  const statusDenominator = Math.max(
    summary?.totalOrders ?? 0,
    totalStatusSum,
    1
  );

  const activeMenuCount = summary?.activeMenuCount ?? 0;
  const availableMenuCount = summary?.availableMenuCount ?? 0;
  const soldOutMenuCount = summary?.soldOutMenuCount ?? 0;
  const menuDenominator = Math.max(
    activeMenuCount,
    availableMenuCount + soldOutMenuCount,
    0
  );
  const availablePct =
    menuDenominator > 0
      ? Math.round((availableMenuCount / menuDenominator) * 100)
      : 0;
  const soldOutPct =
    menuDenominator > 0
      ? Math.round((soldOutMenuCount / menuDenominator) * 100)
      : 0;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Staff Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Daily overview of canteen orders, kitchen workload, and active menu
            availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {lastUpdated && (
            <span className="font-mono-tabular mr-1 text-xs text-slate-400">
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

          <Link
            href="/staff/orders"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap"
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Orders Queue</span>
          </Link>
        </div>
      </div>

      {/* Preview Mode Notice */}
      {previewReason && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Preview Mode — Sample Data</p>
              <p className="mt-0.5 text-xs text-amber-800">{previewReason}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={refreshing}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100/60 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            Retry Live API
          </button>
        </div>
      )}

      {/* Real Error Banner (e.g. 401, 403, 500) */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle
              className="h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>

          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={refreshing}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : summary ? (
        <div className="space-y-6">
          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Pending"
              value={counts.Pending}
              subtitle="Awaiting staff review"
              icon={Clock}
              tone="amber"
              href="/staff/orders"
            />

            <KpiCard
              label="In Kitchen"
              value={inKitchenCount}
              subtitle={`${counts.Accepted} accepted · ${counts.Preparing} preparing`}
              icon={Flame}
              tone="sky"
              href="/staff/orders"
            />

            <KpiCard
              label="Today's Order Total"
              value={formatLKR(summary.todayTotalRevenue)}
              subtitle={`${summary.todayOrderCount} orders today · excl. rejected`}
              icon={Banknote}
              tone="emerald"
            />

            <KpiCard
              label="Active Menu Items"
              value={activeMenuCount}
              subtitle={`${availableMenuCount} available · ${soldOutMenuCount} sold out`}
              icon={UtensilsCrossed}
              tone="slate"
              href="/staff/menu"
            />
          </div>

          {/* Status Breakdown & Menu Availability */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Order Status Breakdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Order Status Breakdown
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Live distribution across the canteen order lifecycle.
                  </p>
                </div>

                <span className="font-mono-tabular rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {summary.totalOrders} total
                </span>
              </div>

              <ul className="mt-5 space-y-4">
                {ORDER_STATUSES.map((status) => {
                  const count = counts[status] ?? 0;
                  const pct =
                    summary.totalOrders > 0 || totalStatusSum > 0
                      ? Math.round((count / statusDenominator) * 100)
                      : 0;

                  return (
                    <li key={status}>
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <StatusBadge status={status} />
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-tabular text-xs text-slate-400">
                            {pct}%
                          </span>
                          <span className="font-mono-tabular min-w-8 text-right text-sm font-bold text-slate-900">
                            {count}
                          </span>
                        </div>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ease-settle ${STATUS_BAR_COLORS[status]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Menu Availability Summary */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div>
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Menu Availability
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Snapshot of active items visible to customers.
                  </p>
                </div>

                <div className="mt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Available Rate
                    </span>
                    <span className="font-mono-tabular text-lg font-bold text-emerald-700">
                      {availablePct}%
                    </span>
                  </div>

                  <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    {availablePct > 0 && (
                      <div
                        className="h-full bg-emerald-600 transition-all duration-300 ease-settle"
                        style={{ width: `${availablePct}%` }}
                        aria-label={`${availablePct}% available`}
                      />
                    )}
                    {soldOutPct > 0 && (
                      <div
                        className="h-full bg-amber-400 transition-all duration-300 ease-settle"
                        style={{ width: `${soldOutPct}%` }}
                        aria-label={`${soldOutPct}% sold out`}
                      />
                    )}
                  </div>
                </div>

                <dl className="mt-6 space-y-3 divide-y divide-slate-100 text-sm">
                  <div className="flex items-center justify-between pt-0">
                    <dt className="text-slate-600">Active Items</dt>
                    <dd className="font-mono-tabular font-bold text-slate-900">
                      {activeMenuCount}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <dt className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full bg-emerald-600"
                        aria-hidden="true"
                      />
                      <span>Available</span>
                    </dt>
                    <dd className="font-mono-tabular font-semibold text-emerald-700">
                      {availableMenuCount}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <dt className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full bg-amber-400"
                        aria-hidden="true"
                      />
                      <span>Sold Out</span>
                    </dt>
                    <dd className="font-mono-tabular font-semibold text-amber-700">
                      {soldOutMenuCount}
                    </dd>
                  </div>
                </dl>
              </div>

              <Link
                href="/staff/menu"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Manage Menu</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Recent Orders
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Latest orders placed at the campus canteen.
                </p>
              </div>

              <Link
                href="/staff/orders"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:text-emerald-800"
              >
                <span>Open Orders Queue</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {summary.recentOrders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="font-display text-base font-bold text-slate-900">
                  No recent orders yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Incoming customer orders will appear here as soon as they are
                  placed.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <th className="px-6 py-3.5">Order</th>
                        <th className="px-4 py-3.5">Customer</th>
                        <th className="px-4 py-3.5">Items</th>
                        <th className="px-4 py-3.5 text-right">Total</th>
                        <th className="px-6 py-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {summary.recentOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="transition-colors hover:bg-slate-50/60"
                        >
                          <td className="whitespace-nowrap px-6 py-4 align-top">
                            <Link
                              href="/staff/orders"
                              className="font-mono-tabular text-sm font-bold text-slate-900 hover:text-emerald-700"
                            >
                              {formatOrderNumber(order.id)}
                            </Link>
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

                          <td className="font-mono-tabular whitespace-nowrap px-4 py-4 align-top text-right font-semibold text-slate-900">
                            {formatLKR(order.total_amount)}
                          </td>

                          <td className="px-6 py-4 align-top text-right">
                            <StatusBadge status={order.status} compact />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {summary.recentOrders.map((order) => (
                    <article key={order.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link
                            href="/staff/orders"
                            className="font-mono-tabular text-sm font-bold text-slate-900 hover:text-emerald-700"
                          >
                            {formatOrderNumber(order.id)}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {order.customer_name || order.customer_username} ·{" "}
                            {formatRelativeTime(order.created_at)}
                          </p>
                        </div>

                        <StatusBadge status={order.status} compact />
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <p className="text-sm text-slate-700">
                          {summarizeItems(order)}
                        </p>
                        <span className="font-mono-tabular shrink-0 text-sm font-bold text-slate-900">
                          {formatLKR(order.total_amount)}
                        </span>
                      </div>

                      {order.notes?.trim() && (
                        <p className="mt-1.5 text-xs text-amber-800">
                          Note: &ldquo;{order.notes.trim()}&rdquo;
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

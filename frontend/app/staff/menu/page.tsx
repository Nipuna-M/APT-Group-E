"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Coffee,
  Cookie,
  IceCreamCone,
  Info,
  Loader2,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  UtensilsCrossed,
  X,
} from "lucide-react";

import { DeleteConfirmModal } from "@/components/staff-menu/DeleteConfirmModal";
import { MenuFormModal } from "@/components/staff-menu/MenuFormModal";
import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";
import { formatLKR } from "@/lib/format";
import type { MenuCategory, MenuItem } from "@/types";

type CategoryFilter = "All" | MenuCategory;

const CATEGORY_TABS: Array<{ value: CategoryFilter; label: string }> = [
  { value: "All", label: "All" },
  { value: "Meals", label: "Meals" },
  { value: "Snacks", label: "Snacks" },
  { value: "Beverages", label: "Beverages" },
  { value: "Desserts", label: "Desserts" },
];

const VALID_CATEGORIES = new Set<MenuCategory>([
  "Meals",
  "Snacks",
  "Beverages",
  "Desserts",
]);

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

const SEARCH_DEBOUNCE_MS = 300;

function toNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toMenuCategory(value: unknown): MenuCategory {
  if (typeof value === "string") {
    if (VALID_CATEGORIES.has(value as MenuCategory)) {
      return value as MenuCategory;
    }
    const capitalized =
      value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    if (VALID_CATEGORIES.has(capitalized as MenuCategory)) {
      return capitalized as MenuCategory;
    }
  }
  return "Meals";
}

function normalizeMenuItem(raw: unknown, index: number): MenuItem {
  const record = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  return {
    id: toNumber(record.id) || index + 1,
    name: typeof record.name === "string" ? record.name : "Menu Item",
    description:
      typeof record.description === "string" ? record.description : "",
    price: toNumber(record.price),
    category: toMenuCategory(record.category),
    image: typeof record.image === "string" ? record.image : "",
    artworkKey:
      typeof record.artworkKey === "string" ? record.artworkKey : undefined,
    is_available:
      typeof record.is_available === "boolean" ? record.is_available : true,
    is_active: typeof record.is_active === "boolean" ? record.is_active : true,
  };
}

function extractMenuList(response: unknown): MenuItem[] {
  if (Array.isArray(response)) {
    return response.map((item, idx) => normalizeMenuItem(item, idx));
  }
  if (
    response &&
    typeof response === "object" &&
    Array.isArray((response as Record<string, unknown>).results)
  ) {
    return (
      (response as { results: unknown[] }).results
    ).map((item, idx) => normalizeMenuItem(item, idx));
  }
  return [];
}

function buildInitialPreviewItems(): MenuItem[] {
  return [
    {
      id: 1,
      name: "Rice and Curry",
      description: "Steamed white rice with dhal, vegetable curries, and papadam.",
      price: 250,
      category: "Meals",
      image: "",
      is_available: true,
      is_active: true,
    },
    {
      id: 2,
      name: "Fried Rice",
      description: "Wok-tossed basmati rice with vegetables, egg, and chili paste.",
      price: 400,
      category: "Meals",
      image: "",
      is_available: true,
      is_active: true,
    },
    {
      id: 3,
      name: "Fish Bun",
      description: "Warm bakery bun filled with spiced tuna and potato mix.",
      price: 80,
      category: "Snacks",
      image: "",
      is_available: false,
      is_active: true,
    },
    {
      id: 4,
      name: "Plain Tea",
      description: "Freshly brewed Ceylon black tea served hot at the counter.",
      price: 40,
      category: "Beverages",
      image: "",
      is_available: true,
      is_active: true,
    },
    {
      id: 5,
      name: "Watalappan",
      description: "Traditional coconut custard pudding sweetened with kithul jaggery.",
      price: 120,
      category: "Desserts",
      image: "",
      is_available: true,
      is_active: true,
    },
    {
      id: 6,
      name: "String Hoppers (Archived)",
      description: "Seasonal breakfast portion currently removed from daily service.",
      price: 180,
      category: "Meals",
      image: "",
      is_available: false,
      is_active: false,
    },
  ];
}

function filterPreviewItems(
  items: MenuItem[],
  category: CategoryFilter,
  search: string,
  includeInactive: boolean
): MenuItem[] {
  const query = search.trim().toLowerCase();

  return items.filter((item) => {
    if (!includeInactive && !item.is_active) return false;
    if (category !== "All" && item.category !== category) return false;
    if (query) {
      const haystack = `${item.name} ${item.description} ${item.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function formDataToMenuFields(
  formData: FormData,
  existingImage = ""
): Omit<MenuItem, "id" | "is_active"> {
  const rawImage = formData.get("image");
  const nextImage =
    rawImage instanceof File ? URL.createObjectURL(rawImage) : existingImage;

  return {
    name: String(formData.get("name") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    price: toNumber(formData.get("price")),
    category: toMenuCategory(formData.get("category")),
    image: nextImage,
    is_available: String(formData.get("is_available")) === "true",
  };
}

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

interface MenuThumbnailProps {
  item: MenuItem;
  sizeClass?: string;
}

function MenuThumbnail({
  item,
  sizeClass = "h-12 w-14",
}: MenuThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const visual = CATEGORY_VISUALS[item.category] ?? CATEGORY_VISUALS.Meals;
  const FallbackIcon = visual.Icon;
  const showImage = Boolean(item.image) && failedSrc !== item.image;

  return (
    <div
      className={`relative flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 ${
        showImage ? "bg-slate-100" : visual.bg
      }`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image}
          alt={item.name}
          onError={() => setFailedSrc(item.image)}
          className="h-full w-full object-cover"
        />
      ) : (
        <FallbackIcon
          className={`h-4 w-4 ${visual.iconColor}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function MenuTableSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      aria-busy="true"
      aria-label="Loading menu items"
    >
      <div className="divide-y divide-slate-100">
        {[1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="flex animate-pulse flex-wrap items-center justify-between gap-4 px-5 py-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-14 rounded-lg bg-slate-200" />
              <div className="space-y-2">
                <div className="h-4 w-36 rounded bg-slate-200" />
                <div className="h-3 w-52 rounded bg-slate-100" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-6 w-20 rounded-md bg-slate-100" />
              <div className="h-4 w-16 rounded bg-slate-200" />
              <div className="h-8 w-24 rounded-lg bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StaffMenuPage() {
  const { user, loading: authLoading } = useAuth();

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [includeInactive, setIncludeInactive] = useState(false);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [previewStore, setPreviewStore] = useState<MenuItem[] | null>(null);
  const [previewReason, setPreviewReason] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [togglingById, setTogglingById] = useState<Record<number, boolean>>({});

  // Create / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formInstanceKey, setFormInstanceKey] = useState(0);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Deactivate / Reactivate Modal state
  const [confirmItem, setConfirmItem] = useState<MenuItem | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    "deactivate" | "reactivate"
  >("deactivate");
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const previewStoreRef = useRef<MenuItem[] | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    previewStoreRef.current = previewStore;
  }, [previewStore]);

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
  const userId = isStaff ? user?.id ?? null : null;
  const currentQueryKey =
    userId !== null
      ? `${userId}|${categoryFilter}|${debouncedSearch}|${includeInactive}`
      : null;

  const isPreviewMode = previewReason !== null;

  const loadMenu = useCallback(
    async (
      queryKey: string,
      category: CategoryFilter,
      search: string,
      withInactive: boolean
    ) => {
      const seq = ++requestSeqRef.current;

      try {
        const response = await api.getMenuItems({
          category: category === "All" ? undefined : category,
          search: search || undefined,
          include_inactive: withInactive || undefined,
        });

        if (!isMountedRef.current || seq !== requestSeqRef.current) return;

        setItems(extractMenuList(response));
        setPreviewStore(null);
        setPreviewReason(null);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        if (!isMountedRef.current || seq !== requestSeqRef.current) return;

        if (err instanceof ApiError && err.status === 401) {
          setPreviewReason(null);
          setPreviewStore(null);
          setError("Your session has expired. Please sign in again.");
        } else if (err instanceof ApiError && err.status === 403) {
          setPreviewReason(null);
          setPreviewStore(null);
          setError("You do not have permission to manage the canteen menu.");
        } else if (err instanceof ApiError && err.status === 404) {
          const seed = previewStoreRef.current ?? buildInitialPreviewItems();
          setPreviewStore(seed);
          setError(null);
          setPreviewReason(
            "Live endpoint /api/menu-items/ returned 404. Showing clearly labeled sample preview data (edits remain in memory only)."
          );
          setLastUpdated(new Date());
        } else if (!(err instanceof ApiError)) {
          const seed = previewStoreRef.current ?? buildInitialPreviewItems();
          setPreviewStore(seed);
          setError(null);
          setPreviewReason(
            "Backend API is currently unreachable. Showing clearly labeled sample preview data (edits remain in memory only)."
          );
          setLastUpdated(new Date());
        } else {
          setPreviewReason(null);
          setPreviewStore(null);
          setError(err.message || "Unable to load canteen menu items.");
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
      await loadMenu(
        currentQueryKey as string,
        categoryFilter,
        debouncedSearch,
        includeInactive
      );
    }

    void fetchInitial();
  }, [
    authLoading,
    currentQueryKey,
    categoryFilter,
    debouncedSearch,
    includeInactive,
    loadMenu,
  ]);

  const displayedItems = useMemo(() => {
    if (isPreviewMode && previewStore) {
      return filterPreviewItems(
        previewStore,
        categoryFilter,
        debouncedSearch,
        includeInactive
      );
    }
    return items;
  }, [
    isPreviewMode,
    previewStore,
    items,
    categoryFilter,
    debouncedSearch,
    includeInactive,
  ]);

  const handleManualRefresh = useCallback(async () => {
    if (!currentQueryKey) return;
    setRefreshing(true);
    try {
      await loadMenu(
        currentQueryKey,
        categoryFilter,
        debouncedSearch,
        includeInactive
      );
    } finally {
      if (isMountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [
    currentQueryKey,
    categoryFilter,
    debouncedSearch,
    includeInactive,
    loadMenu,
  ]);

  const openCreateModal = () => {
    setFormMode("create");
    setEditingItem(null);
    setFormError(null);
    setFormInstanceKey((k) => k + 1);
    setFormOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setFormMode("edit");
    setEditingItem(item);
    setFormError(null);
    setFormInstanceKey((k) => k + 1);
    setFormOpen(true);
  };

  const handleFormSubmit = async (formData: FormData) => {
    setFormError(null);
    setActionError(null);
    setFormSubmitting(true);

    try {
      if (isPreviewMode) {
        const fields = formDataToMenuFields(
          formData,
          formMode === "edit" ? editingItem?.image ?? "" : ""
        );
        if (formMode === "create") {
          setPreviewStore((prev) => {
            const list = prev ?? buildInitialPreviewItems();
            const nextId =
              list.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
            return [{ id: nextId, is_active: true, ...fields }, ...list];
          });
          setFeedback(
            `Preview: "${fields.name}" added to local sample menu.`
          );
        } else if (editingItem) {
          setPreviewStore((prev) =>
            (prev ?? []).map((entry) =>
              entry.id === editingItem.id ? { ...entry, ...fields } : entry
            )
          );
          setFeedback(`Preview: "${fields.name}" updated locally.`);
        }
        setLastUpdated(new Date());
        setFormOpen(false);
        return;
      }

      if (formMode === "create") {
        const created = await api.createMenuItem(formData);
        if (!isMountedRef.current) return;
        const normalized = normalizeMenuItem(created, 0);
        setFeedback(`"${normalized.name}" added to the menu.`);
      } else if (editingItem) {
        const updated = await api.updateMenuItem(editingItem.id, formData);
        if (!isMountedRef.current) return;
        const normalized = normalizeMenuItem(updated, 0);
        setFeedback(`"${normalized.name}" updated successfully.`);
      }

      setFormOpen(false);
      if (currentQueryKey) {
        await loadMenu(
          currentQueryKey,
          categoryFilter,
          debouncedSearch,
          includeInactive
        );
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save menu item. Please check your entries."
      );
    } finally {
      if (isMountedRef.current) {
        setFormSubmitting(false);
      }
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    if (!item.is_active || togglingById[item.id]) return;

    const nextAvailable = !item.is_available;
    setActionError(null);
    setTogglingById((prev) => ({ ...prev, [item.id]: true }));

    try {
      if (isPreviewMode) {
        setPreviewStore((prev) =>
          (prev ?? []).map((entry) =>
            entry.id === item.id
              ? { ...entry, is_available: nextAvailable }
              : entry
          )
        );
        setFeedback(
          `Preview: "${item.name}" marked as ${nextAvailable ? "Available" : "Sold Out"}.`
        );
        setLastUpdated(new Date());
        return;
      }

      const updated = await api.updateMenuItem(item.id, {
        is_available: nextAvailable,
      });
      if (!isMountedRef.current) return;

      const normalized = normalizeMenuItem(updated, 0);
      setItems((prev) =>
        prev.map((entry) => (entry.id === normalized.id ? normalized : entry))
      );
      setLastUpdated(new Date());
      setFeedback(
        `"${normalized.name}" marked as ${normalized.is_available ? "Available" : "Sold Out"}.`
      );
    } catch (err) {
      if (!isMountedRef.current) return;
      setActionError(
        err instanceof Error
          ? err.message
          : `Failed to update availability for "${item.name}".`
      );
    } finally {
      if (isMountedRef.current) {
        setTogglingById((prev) => {
          const copy = { ...prev };
          delete copy[item.id];
          return copy;
        });
      }
    }
  };

  const openConfirmModal = (
    item: MenuItem,
    action: "deactivate" | "reactivate"
  ) => {
    setConfirmItem(item);
    setConfirmAction(action);
    setConfirmError(null);
  };

  const handleConfirmAction = async (item: MenuItem) => {
    setConfirmError(null);
    setActionError(null);
    setConfirmSubmitting(true);

    try {
      if (isPreviewMode) {
        const nextActive = confirmAction === "reactivate";
        setPreviewStore((prev) =>
          (prev ?? []).map((entry) =>
            entry.id === item.id ? { ...entry, is_active: nextActive } : entry
          )
        );
        setFeedback(
          `Preview: "${item.name}" ${nextActive ? "reactivated" : "deactivated"} locally.`
        );
        setLastUpdated(new Date());
        setConfirmItem(null);
        return;
      }

      if (confirmAction === "deactivate") {
        await api.deactivateMenuItem(item.id);
        if (!isMountedRef.current) return;
        setFeedback(`"${item.name}" deactivated (hidden from customers).`);
      } else {
        await api.updateMenuItem(item.id, { is_active: true });
        if (!isMountedRef.current) return;
        setFeedback(`"${item.name}" reactivated and restored to the catalog.`);
      }

      setConfirmItem(null);
      if (currentQueryKey) {
        await loadMenu(
          currentQueryKey,
          categoryFilter,
          debouncedSearch,
          includeInactive
        );
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      setConfirmError(
        err instanceof Error
          ? err.message
          : `Unable to ${confirmAction} "${item.name}".`
      );
    } finally {
      if (isMountedRef.current) {
        setConfirmSubmitting(false);
      }
    }
  };

  const loading = currentQueryKey !== null && loadedKey !== currentQueryKey;

  if (authLoading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded bg-slate-100" />
        </div>
        <MenuTableSkeleton />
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
            Sign in with a canteen staff account to add, edit, or manage menu
            item availability.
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
            Menu management is restricted to canteen staff accounts. You can
            browse available dishes on the main menu.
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

  const hasActiveFilters =
    categoryFilter !== "All" || debouncedSearch !== "" || includeInactive;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Manage Menu
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Create dishes, update prices and photos, toggle stock status, or
            archive inactive menu items.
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

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Menu Item</span>
          </button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter menu items by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setCategoryFilter(tab.value);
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

          {/* Include Inactive Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={includeInactive}
            onClick={() => setIncludeInactive((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              includeInactive
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span
              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                includeInactive ? "bg-emerald-700" : "bg-slate-300"
              }`}
              aria-hidden="true"
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                  includeInactive ? "translate-x-3.5" : "translate-x-0.5"
                }`}
              />
            </span>
            <span>Include Inactive</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by item name or description..."
              aria-label="Search menu items"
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
                {displayedItems.length}
              </span>{" "}
              {displayedItems.length === 1 ? "item" : "items"}
            </p>
          )}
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

      {/* Feedback Banner */}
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

      {/* Error Banner */}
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

      {/* Menu Content */}
      {loading ? (
        <MenuTableSkeleton />
      ) : displayedItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            No matching menu items
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
            {hasActiveFilters
              ? "Try switching categories, clearing your search query, or toggling Include Inactive."
              : "Add your first canteen menu item to start taking orders."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("All");
                  setSearchInput("");
                  setIncludeInactive(false);
                }}
                className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Menu Item</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5">Item</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5 text-right">Price</th>
                    <th className="px-4 py-3.5">Availability</th>
                    <th className="px-4 py-3.5">Catalog Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedItems.map((item) => {
                    const isToggling = Boolean(togglingById[item.id]);

                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors hover:bg-slate-50/60 ${
                          item.is_active ? "" : "bg-slate-50/40 opacity-75"
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3.5">
                            <MenuThumbnail item={item} />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                {item.name}
                              </p>
                              <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">
                                {item.description || "No description"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                            {item.category}
                          </span>
                        </td>

                        <td className="font-mono-tabular px-4 py-4 text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatLKR(item.price)}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                              item.is_available
                                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                                : "border-amber-300 bg-amber-50 text-amber-900"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.is_available
                                  ? "bg-emerald-600"
                                  : "bg-amber-600"
                              }`}
                              aria-hidden="true"
                            />
                            <span>
                              {item.is_available ? "Available" : "Sold Out"}
                            </span>
                          </span>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                              item.is_active
                                ? "border-slate-200 bg-white text-slate-700"
                                : "border-slate-300 bg-slate-100 text-slate-500"
                            }`}
                          >
                            {item.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleAvailability(item)}
                              disabled={!item.is_active || isToggling}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                              {isToggling && (
                                <Loader2
                                  className="h-3 w-3 animate-spin"
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {item.is_available
                                  ? "Mark Sold Out"
                                  : "Mark Available"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Edit</span>
                            </button>

                            {item.is_active ? (
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmModal(item, "deactivate")
                                }
                                aria-label={`Deactivate ${item.name}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 hover:border-red-300 cursor-pointer"
                              >
                                <Archive
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Deactivate</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmModal(item, "reactivate")
                                }
                                aria-label={`Reactivate ${item.name}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 hover:border-emerald-300 cursor-pointer"
                              >
                                <RotateCcw
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Reactivate</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-4 md:hidden">
            {displayedItems.map((item) => {
              const isToggling = Boolean(togglingById[item.id]);

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs ${
                    item.is_active ? "" : "opacity-80"
                  }`}
                >
                  <div className="flex items-start gap-3.5 border-b border-slate-100 pb-3">
                    <MenuThumbnail item={item} sizeClass="h-14 w-16" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {item.name}
                        </p>
                        <span className="font-mono-tabular shrink-0 text-sm font-bold text-slate-900">
                          {formatLKR(item.price)}
                        </span>
                      </div>

                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {item.description || "No description"}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {item.category}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            item.is_available
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-amber-300 bg-amber-50 text-amber-900"
                          }`}
                        >
                          {item.is_available ? "Available" : "Sold Out"}
                        </span>
                        {!item.is_active && (
                          <span className="rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleAvailability(item)}
                      disabled={!item.is_active || isToggling}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      {isToggling && (
                        <Loader2
                          className="h-3 w-3 animate-spin"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {item.is_available ? "Mark Sold Out" : "Mark Available"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    {item.is_active ? (
                      <button
                        type="button"
                        onClick={() => openConfirmModal(item, "deactivate")}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Deactivate</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openConfirmModal(item, "reactivate")}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reactivate</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <MenuFormModal
          key={formInstanceKey}
          open={formOpen}
          mode={formMode}
          initialItem={editingItem}
          onClose={() => {
            if (!formSubmitting) {
              setFormOpen(false);
              setFormError(null);
            }
          }}
          onSubmit={handleFormSubmit}
          submitting={formSubmitting}
          serverError={formError}
        />
      )}

      {/* Soft-Delete / Reactivate Confirmation Modal */}
      <DeleteConfirmModal
        item={confirmItem}
        action={confirmAction}
        onClose={() => {
          if (!confirmSubmitting) {
            setConfirmItem(null);
            setConfirmError(null);
          }
        }}
        onConfirm={handleConfirmAction}
        submitting={confirmSubmitting}
        error={confirmError}
      />
    </section>
  );
}


import type {
  DashboardSummary,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  User,
} from "@/types";

const TOKEN_STORAGE_KEY = "uwu_canteen_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;

  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function extractErrorMessage(data: unknown, status: number): string {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string" && record.detail.trim()) {
      return record.detail.trim();
    }

    const parts: string[] = [];
    for (const [key, value] of Object.entries(record)) {
      const message = Array.isArray(value)
        ? value.filter((item) => typeof item === "string").join(" ")
        : typeof value === "string"
          ? value
          : "";
      if (!message.trim()) continue;
      parts.push(
        key === "non_field_errors"
          ? message.trim()
          : `${key}: ${message.trim()}`
      );
    }

    if (parts.length > 0) {
      return parts.join(" · ");
    }
  }

  return `Request failed (${status})`;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();

  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Token ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, response.status),
      response.status
    );
  }

  return data as T;
}

export const api = {
  // Authentication
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>("/api/auth/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  register: (payload: {
    username: string;
    password: string;
    fullName: string;
    studentOrStaffId: string;
  }) =>
    request<{ token: string; user: User }>("/api/auth/register/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ detail: string }>("/api/auth/logout/", {
      method: "POST",
    }),

  me: () => request<{ user: User }>("/api/auth/me/"),

  // Menu
  getMenuItems: (params?: {
    search?: string;
    category?: string;
    available?: string;
    include_inactive?: boolean;
  }) => {
    const query = new URLSearchParams();

    if (params?.search) query.set("search", params.search);
    if (params?.category && params.category !== "All") {
      query.set("category", params.category);
    }
    if (params?.available) query.set("available", params.available);
    if (params?.include_inactive) {
      query.set("include_inactive", "true");
    }

    const qs = query.toString();

    return request<{ results: MenuItem[] }>(
      `/api/menu-items/${qs ? `?${qs}` : ""}`
    );
  },

  getMenuItem: (id: number) =>
    request<MenuItem>(`/api/menu-items/${id}/`),

  createMenuItem: (
    payload:
      | {
          name: string;
          description: string;
          price: number;
          category: MenuCategory;
          image?: string;
          artworkKey?: string;
          is_available: boolean;
        }
      | FormData
  ) =>
    request<MenuItem>("/api/menu-items/", {
      method: "POST",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  updateMenuItem: (
    id: number,
    payload: Partial<Omit<MenuItem, "id">> | FormData
  ) =>
    request<MenuItem>(`/api/menu-items/${id}/`, {
      method: "PATCH",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  deactivateMenuItem: (id: number) =>
    request<{ detail: string; item: MenuItem }>(
      `/api/menu-items/${id}/`,
      {
        method: "DELETE",
      }
    ),

  // Customer orders
  placeOrder: (payload: {
    notes: string;
    items: Array<{ menu_item: number; quantity: number }>;
  }) =>
    request<Order>("/api/orders/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMyOrders: () =>
    request<{ results: Order[] }>("/api/orders/"),

  getMyOrder: (id: number) =>
    request<Order>(`/api/orders/${id}/`),

  // Staff orders and dashboard
  getStaffOrders: (params?: {
    status?: string;
    search?: string;
  }) => {
    const query = new URLSearchParams();

    if (params?.status && params.status !== "All") {
      query.set("status", params.status);
    }
    if (params?.search) query.set("search", params.search);

    const qs = query.toString();

    return request<{ results: Order[] }>(
      `/api/staff/orders/${qs ? `?${qs}` : ""}`
    );
  },

  updateOrderStatus: (id: number, status: OrderStatus) =>
    request<Order>(`/api/staff/orders/${id}/status/`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  getStaffDashboard: () =>
    request<DashboardSummary>("/api/staff/dashboard/"),
};

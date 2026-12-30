
export type MenuCategory =
  | "Meals"
  | "Snacks"
  | "Beverages"
  | "Desserts";

export type OrderStatus =
  | "Pending"
  | "Accepted"
  | "Preparing"
  | "Ready for Collection"
  | "Completed"
  | "Rejected";

export interface User {
  id: number;
  username: string;
  fullName: string;
  studentOrStaffId: string;
  is_staff: boolean;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: MenuCategory;
  image: string;
  artworkKey?: string;
  is_available: boolean;
  is_active: boolean;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface OrderItem {
  id: number;
  menu_item: number;
  menu_item_name: string;
  menu_item_category: MenuCategory;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Order {
  id: number;
  customer: number;
  customer_username: string;
  customer_name: string;
  created_at: string;
  status: OrderStatus;
  total_amount: number;
  notes: string;
  items: OrderItem[];
}

export interface DashboardSummary {
  statusCounts: Record<OrderStatus, number>;
  todayOrderCount: number;
  todayTotalRevenue: number;
  totalOrders: number;
  activeMenuCount: number;
  availableMenuCount: number;
  soldOutMenuCount: number;
  recentOrders: Order[];
}

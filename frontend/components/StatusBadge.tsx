
import {
  CheckCheck,
  CheckCircle2,
  Clock,
  Flame,
  PackageCheck,
  XCircle,
} from "lucide-react";

import type { OrderStatus } from "@/types";

interface StatusBadgeProps {
  status: OrderStatus;
  compact?: boolean;
}

const STATUS_META: Record<
  OrderStatus,
  {
    classes: string;
    Icon: typeof Clock;
    shortLabel: string;
  }
> = {
  Pending: {
    classes: "border-amber-300 bg-amber-50 text-amber-900",
    Icon: Clock,
    shortLabel: "Pending",
  },
  Accepted: {
    classes: "border-slate-300 bg-slate-100 text-slate-800",
    Icon: CheckCircle2,
    shortLabel: "Accepted",
  },
  Preparing: {
    classes: "border-sky-300 bg-sky-50 text-sky-900",
    Icon: Flame,
    shortLabel: "Preparing",
  },
  "Ready for Collection": {
    classes: "border-emerald-300 bg-emerald-50 text-emerald-900",
    Icon: PackageCheck,
    shortLabel: "Ready for Collection",
  },
  Completed: {
    classes: "border-slate-200 bg-white text-slate-700",
    Icon: CheckCheck,
    shortLabel: "Completed",
  },
  Rejected: {
    classes: "border-red-300 bg-red-50 text-red-900",
    Icon: XCircle,
    shortLabel: "Rejected",
  },
};

export function StatusBadge({
  status,
  compact = false,
}: StatusBadgeProps) {
  const meta = STATUS_META[status] || STATUS_META.Pending;
  const Icon = meta.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${meta.classes}`}
    >
      <Icon
        className="h-3.5 w-3.5 shrink-0"
        aria-hidden="true"
      />

      <span>
        {compact && status === "Ready for Collection"
          ? "Ready"
          : meta.shortLabel}
      </span>
    </span>
  );
}

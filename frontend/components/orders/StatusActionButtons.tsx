"use client";

import { useState } from "react";
import {
  Check,
  CheckCheck,
  Flame,
  Loader2,
  PackageCheck,
  X,
} from "lucide-react";

import { ALLOWED_TRANSITIONS } from "@/lib/format";
import type { OrderStatus } from "@/types";

interface StatusActionButtonsProps {
  status: OrderStatus;
  onTransition: (nextStatus: OrderStatus) => void | Promise<void>;
  updatingStatus?: OrderStatus | null;
  disabled?: boolean;
  size?: "sm" | "md";
}

const ACTION_META: Partial<
  Record<
    OrderStatus,
    {
      label: string;
      Icon: typeof Check;
      classes: string;
    }
  >
> = {
  Accepted: {
    label: "Accept",
    Icon: Check,
    classes:
      "bg-emerald-700 text-white hover:bg-emerald-800 border-transparent",
  },
  Preparing: {
    label: "Start Preparing",
    Icon: Flame,
    classes: "bg-sky-700 text-white hover:bg-sky-800 border-transparent",
  },
  "Ready for Collection": {
    label: "Mark Ready",
    Icon: PackageCheck,
    classes:
      "bg-emerald-700 text-white hover:bg-emerald-800 border-transparent",
  },
  Completed: {
    label: "Mark Completed",
    Icon: CheckCheck,
    classes: "bg-slate-900 text-white hover:bg-slate-800 border-transparent",
  },
  Rejected: {
    label: "Reject",
    Icon: X,
    classes:
      "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:border-red-300",
  },
};

export function StatusActionButtons({
  status,
  onTransition,
  updatingStatus = null,
  disabled = false,
  size = "sm",
}: StatusActionButtonsProps) {
  const [confirmingRejectFor, setConfirmingRejectFor] =
    useState<OrderStatus | null>(null);

  const allowedNext = ALLOWED_TRANSITIONS[status] || [];
  const isBusy = disabled || updatingStatus !== null;
  const isConfirmingReject =
    confirmingRejectFor === status && allowedNext.includes("Rejected");

  if (allowedNext.length === 0) {
    return (
      <span className="text-xs font-medium text-slate-400">
        {status === "Completed" ? "Order completed" : "No further actions"}
      </span>
    );
  }

  const sizeClasses =
    size === "md" ? "px-3.5 py-2 text-xs" : "px-2.5 py-1.5 text-xs";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowedNext.map((nextStatus) => {
        const meta = ACTION_META[nextStatus];
        if (!meta) return null;

        const Icon = meta.Icon;
        const isThisLoading = updatingStatus === nextStatus;

        if (nextStatus === "Rejected" && isConfirmingReject) {
          return (
            <div key={nextStatus} className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setConfirmingRejectFor(null);
                  void onTransition("Rejected");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border border-red-700 bg-red-600 font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer whitespace-nowrap ${sizeClasses}`}
              >
                {isThisLoading ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Confirm Reject</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmingRejectFor(null)}
                className={`inline-flex items-center rounded-lg border border-slate-200 bg-white font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer whitespace-nowrap ${sizeClasses}`}
              >
                Cancel
              </button>
            </div>
          );
        }

        return (
          <button
            key={nextStatus}
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (nextStatus === "Rejected") {
                setConfirmingRejectFor(status);
                return;
              }
              setConfirmingRejectFor(null);
              void onTransition(nextStatus);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer whitespace-nowrap ${meta.classes} ${sizeClasses}`}
          >
            {isThisLoading ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}

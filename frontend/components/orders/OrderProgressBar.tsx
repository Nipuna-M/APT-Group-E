import { PackageCheck, XCircle } from "lucide-react";

import { ORDER_LIFECYCLE_STEPS } from "@/lib/format";
import type { OrderStatus } from "@/types";

interface OrderProgressBarProps {
  status: OrderStatus;
}

export function OrderProgressBar({ status }: OrderProgressBarProps) {
  if (status === "Rejected") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900"
      >
        <XCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">Order Rejected by Canteen Staff</p>
          <p className="mt-0.5 text-xs text-red-700">
            This order could not be fulfilled. Please check at the canteen
            counter or place a new order from available items.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = ORDER_LIFECYCLE_STEPS.indexOf(status);
  const safeIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div
      role="progressbar"
      aria-label="Order preparation progress"
      aria-valuemin={1}
      aria-valuemax={ORDER_LIFECYCLE_STEPS.length}
      aria-valuenow={safeIndex + 1}
      aria-valuetext={status}
    >
      <ol className="grid grid-cols-5 gap-2 sm:gap-3">
        {ORDER_LIFECYCLE_STEPS.map((step, index) => {
          const isReached = index <= safeIndex;
          const isCurrent = index === safeIndex;

          return (
            <li key={step} className="min-w-0">
              <div
                className={`h-1.5 w-full rounded-full transition-colors duration-300 ease-settle ${
                  isReached ? "bg-emerald-700" : "bg-slate-200"
                }`}
              />
              <p
                className={`mt-2 truncate text-[11px] leading-tight sm:text-xs ${
                  isCurrent
                    ? "font-semibold text-emerald-800"
                    : isReached
                      ? "font-medium text-slate-700"
                      : "text-slate-400"
                }`}
                title={step}
              >
                {step}
              </p>
            </li>
          );
        })}
      </ol>

      {status === "Ready for Collection" && (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
          <PackageCheck
            className="h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <span>
            Ready for collection! Show your order number at the canteen counter
            and pay in cash.
          </span>
        </div>
      )}
    </div>
  );
}

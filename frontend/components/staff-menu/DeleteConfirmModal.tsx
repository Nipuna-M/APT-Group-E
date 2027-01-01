"use client";

import { AlertCircle, Archive, Loader2, RotateCcw } from "lucide-react";

import { Modal } from "@/components/Modal";
import { formatLKR } from "@/lib/format";
import type { MenuItem } from "@/types";

interface DeleteConfirmModalProps {
  item: MenuItem | null;
  action: "deactivate" | "reactivate";
  onClose: () => void;
  onConfirm: (item: MenuItem) => Promise<void>;
  submitting?: boolean;
  error?: string | null;
}

export function DeleteConfirmModal({
  item,
  action,
  onClose,
  onConfirm,
  submitting = false,
  error = null,
}: DeleteConfirmModalProps) {
  const isDeactivate = action === "deactivate";

  return (
    <Modal
      open={item !== null}
      onClose={onClose}
      title={isDeactivate ? "Deactivate Menu Item" : "Reactivate Menu Item"}
      subtitle={
        isDeactivate
          ? "Soft-delete hides this item without removing order history."
          : "Restore this item to the active canteen catalog."
      }
      maxWidth="md"
    >
      {item && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                isDeactivate
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
              aria-hidden="true"
            >
              {isDeactivate ? (
                <Archive className="h-4 w-4" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {item.name}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {item.category} ·{" "}
                <span className="font-mono-tabular">
                  {formatLKR(item.price)}
                </span>
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600">
            {isDeactivate
              ? "This item will be marked inactive (is_active = false) and hidden from customers. Past orders containing it will remain intact, and you can reactivate it anytime."
              : "This item will be marked active (is_active = true) again and shown to customers based on its current availability setting."}
          </p>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => void onConfirm(item)}
              disabled={submitting}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                isDeactivate
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-emerald-700 hover:bg-emerald-800"
              }`}
            >
              {submitting && (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>
                {isDeactivate ? "Deactivate Item" : "Reactivate Item"}
              </span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

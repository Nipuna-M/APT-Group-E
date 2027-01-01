"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertCircle, ImagePlus, Loader2, Trash2 } from "lucide-react";

import { Modal } from "@/components/Modal";
import type { MenuCategory, MenuItem } from "@/types";

const MENU_CATEGORIES: MenuCategory[] = [
  "Meals",
  "Snacks",
  "Beverages",
  "Desserts",
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface MenuFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialItem?: MenuItem | null;
  onClose: () => void;
  onSubmit: (payload: FormData) => Promise<void>;
  submitting?: boolean;
  serverError?: string | null;
}

export function MenuFormModal({
  open,
  mode,
  initialItem = null,
  onClose,
  onSubmit,
  submitting = false,
  serverError = null,
}: MenuFormModalProps) {
  const [name, setName] = useState(initialItem?.name ?? "");
  const [category, setCategory] = useState<MenuCategory>(
    initialItem?.category ?? "Meals"
  );
  const [price, setPrice] = useState(
    initialItem ? String(initialItem.price) : ""
  );
  const [description, setDescription] = useState(
    initialItem?.description ?? ""
  );
  const [isAvailable, setIsAvailable] = useState(
    initialItem?.is_available ?? true
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const previewUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const clearSelectedFile = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      clearSelectedFile();
      return;
    }

    if (!file.type.startsWith("image/")) {
      setValidationError("Please choose a valid image file (PNG, JPG, WebP).");
      clearSelectedFile();
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setValidationError("Image size must be 5 MB or smaller.");
      clearSelectedFile();
      return;
    }

    setValidationError(null);

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setImageFile(file);
    setPreviewUrl(nextUrl);
    setImageLoadFailed(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError("Item name is required.");
      return;
    }
    if (trimmedName.length > 100) {
      setValidationError("Item name must be 100 characters or fewer.");
      return;
    }

    const numericPrice = Number(price);
    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setValidationError("Please enter a valid price greater than 0.");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("category", category);
    formData.append("price", numericPrice.toFixed(2));
    formData.append("description", description.trim());
    formData.append("is_available", String(isAvailable));

    if (imageFile) {
      formData.append("image", imageFile);
    }

    await onSubmit(formData);
  };

  const displayError = validationError || serverError;
  const activePreview =
    previewUrl || (initialItem?.image && !imageLoadFailed ? initialItem.image : null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "create" ? "Add Menu Item" : "Edit Menu Item"}
      subtitle={
        mode === "create"
          ? "Create a new item for the campus canteen menu."
          : `Update details for ${initialItem?.name ?? "this menu item"}.`
      }
      maxWidth="lg"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        {displayError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{displayError}</span>
          </div>
        )}

        {/* Name */}
        <div>
          <label
            htmlFor="menu-item-name"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Item Name <span className="text-red-500">*</span>
          </label>
          <input
            id="menu-item-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="e.g., Chicken Fried Rice"
            required
            disabled={submitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
          />
        </div>

        {/* Category & Price */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="menu-item-category"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Category <span className="text-red-500">*</span>
            </label>
            <select
              id="menu-item-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MenuCategory)}
              disabled={submitting}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
            >
              {MENU_CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="menu-item-price"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Price (LKR) <span className="text-red-500">*</span>
            </label>
            <input
              id="menu-item-price"
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="250.00"
              required
              disabled={submitting}
              className="font-mono-tabular w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="menu-item-description"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Description
          </label>
          <textarea
            id="menu-item-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of ingredients, portion size, or allergens..."
            disabled={submitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50"
          />
        </div>

        {/* Image Upload */}
        <div>
          <label
            htmlFor="menu-item-image"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Dish Image <span className="font-normal normal-case text-slate-400">(optional, max 5 MB)</span>
          </label>

          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
            <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-400">
              {activePreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePreview}
                  alt={name || "Menu item preview"}
                  onError={() => setImageLoadFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <input
                ref={fileInputRef}
                id="menu-item-image"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={submitting}
                className="block w-full text-xs text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-100"
              />

              {imageFile ? (
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="truncate">{imageFile.name}</span>
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    disabled={submitting}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  {mode === "edit" && initialItem?.image
                    ? "Leave empty to keep the current image."
                    : "Uploaded via FormData when saved to the backend."}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Availability Checkbox */}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            disabled={submitting}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
          />
          <div>
            <span className="block text-sm font-semibold text-slate-900">
              Available for ordering
            </span>
            <span className="block text-xs text-slate-500">
              Uncheck to mark this item as Sold Out while keeping it visible on
              the menu.
            </span>
          </div>
        </label>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {submitting && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>
              {mode === "create" ? "Create Item" : "Save Changes"}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

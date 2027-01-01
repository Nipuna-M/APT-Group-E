"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  UserRound,
  UtensilsCrossed,
  X,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import type { User } from "@/types";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  Icon: typeof LayoutDashboard;
}

const STAFF_NAV_ITEMS: NavItem[] = [
  {
    href: "/staff/dashboard",
    label: "Staff Dashboard",
    shortLabel: "Dashboard",
    Icon: LayoutDashboard,
  },
  {
    href: "/staff/orders",
    label: "Orders Queue",
    shortLabel: "Orders Queue",
    Icon: ClipboardList,
  },
  {
    href: "/staff/menu",
    label: "Menu Management",
    shortLabel: "Menu Management",
    Icon: UtensilsCrossed,
  },
];

function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getBreadcrumbLabel(pathname: string): string {
  const active = STAFF_NAV_ITEMS.find((item) =>
    isNavItemActive(pathname, item.href)
  );
  return active ? active.shortLabel : "Overview";
}

interface SidebarContentProps {
  pathname: string;
  user: User | null;
  signingOut: boolean;
  onNavigate?: () => void;
  onSignOut: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
}

function SidebarContent({
  pathname,
  user,
  signingOut,
  onNavigate,
  onSignOut,
  showCloseButton = false,
  onClose,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-5">
        <Link
          href="/staff/dashboard"
          onClick={onNavigate}
          className="min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 rounded-md"
        >
          <span className="block font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            UWU Canteen
          </span>
          <span className="mt-0.5 inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
            Staff Portal
          </span>
        </Link>

        {showCloseButton && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close staff navigation menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors cursor-pointer hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label="Staff navigation"
        className="flex-1 overflow-y-auto px-3 py-5"
      >
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>

        <ul className="space-y-1">
          {STAFF_NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = isNavItemActive(pathname, href);

            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-emerald-700" : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Account & Footer Actions */}
      <div className="shrink-0 border-t border-slate-200 p-3 space-y-2">
        {user && (
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user.fullName || user.username}
              </p>
              <p className="truncate font-mono-tabular text-[11px] text-slate-500">
                @{user.username}
              </p>
            </div>
          </div>
        )}

        <Link
          href="/"
          onClick={onNavigate}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft
            className="h-4 w-4 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <span>Back to Canteen</span>
        </Link>

        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 transition-colors cursor-pointer hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
        >
          {signingOut ? (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );
}

export function StaffSidebar() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const currentLabel = getBreadcrumbLabel(pathname);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);

    try {
      await logout();
      setMobileOpen(false);
      router.push("/login");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      {/* Desktop Fixed-Width Sidebar (240px) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <SidebarContent
          pathname={pathname}
          user={user}
          signingOut={signingOut}
          onSignOut={() => void handleSignOut()}
        />
      </aside>

      {/* Mobile Top Header & Breadcrumb */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open staff navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors cursor-pointer hover:bg-slate-50 hover:text-slate-900"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-sm"
          >
            <Link
              href="/staff/dashboard"
              className="hidden text-slate-500 transition-colors hover:text-slate-900 sm:inline whitespace-nowrap"
            >
              Staff Portal
            </Link>
            <ChevronRight
              className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 sm:inline"
              aria-hidden="true"
            />
            <span className="truncate font-display font-bold text-slate-900">
              {currentLabel}
            </span>
          </nav>
        </div>

        <Link
          href="/staff/dashboard"
          className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          UWU Canteen
        </Link>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Staff navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />

          <aside className="relative z-10 flex h-full w-64 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl">
            <SidebarContent
              pathname={pathname}
              user={user}
              signingOut={signingOut}
              onNavigate={() => setMobileOpen(false)}
              onSignOut={() => void handleSignOut()}
              showCloseButton
              onClose={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}

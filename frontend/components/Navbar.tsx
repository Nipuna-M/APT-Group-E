
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const { user, logout } = useAuth();
  const { itemCount, openDrawer } = useCart();

  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === "/") {
      return pathname === "/" || pathname.startsWith("/menu/");
    }

    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const handleSignOut = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  const navClass = (active: boolean) =>
    `py-1 whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
      active
        ? "text-slate-900 underline decoration-emerald-700 decoration-2 underline-offset-8"
        : ""
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">

        {/* Brand */}
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          UWU Canteen
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <Link href="/" className={navClass(isActive("/"))}>
            Menu
          </Link>

          <Link
            href="/orders"
            className={navClass(isActive("/orders"))}
          >
            My Orders
          </Link>

          <Link
            href="/staff/dashboard"
            className={navClass(pathname.startsWith("/staff"))}
          >
            Staff Portal
          </Link>

          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="py-1 whitespace-nowrap cursor-pointer text-slate-600 transition-colors hover:text-slate-900"
            >
              Sign Out ({user.username})
            </button>
          ) : (
            <Link
              href="/login"
              className={navClass(
                pathname === "/login" || pathname === "/register"
              )}
            >
              Sign In
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {user?.is_staff ? (
            <Link
              href="/staff/orders"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-900"
            >
              Order Queue
            </Link>
          ) : (
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer transition-colors hover:bg-slate-800"
            >
              <ShoppingBag
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                Cart ({itemCount})
              </span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={
              mobileOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2 text-sm font-medium">

            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100"
            >
              Menu
            </Link>

            <Link
              href="/orders"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100"
            >
              My Orders
            </Link>

            <Link
              href="/cart"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100"
            >
              Cart ({itemCount})
            </Link>

            <Link
              href="/staff/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100"
            >
              Staff Portal
            </Link>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg px-3 py-2.5 text-left text-slate-700 hover:bg-slate-100"
              >
                Sign Out ({user.username})
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100"
              >
                Sign In / Register
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { StaffSidebar } from "@/components/staff-menu/StaffSidebar";
import { useAuth } from "@/context/AuthContext";

function StaffSidebarFallback() {
  return (
    <div
      className="h-16 shrink-0 border-b border-slate-200 bg-white lg:h-screen lg:w-60 lg:border-b-0 lg:border-r"
      aria-hidden="true"
    />
  );
}

export default function StaffLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <main className="min-h-screen flex-1 bg-[#F8FAFC]">{children}</main>
    );
  }

  if (!user?.is_staff) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
            >
              UWU Canteen
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Canteen</span>
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] lg:flex-row">
      <Suspense fallback={<StaffSidebarFallback />}>
        <StaffSidebar />
      </Suspense>

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

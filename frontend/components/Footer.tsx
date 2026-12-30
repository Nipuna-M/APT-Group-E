
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">

        <div>
          <p className="font-display text-base font-bold text-slate-900">
            Uva Wellassa University Campus Canteen
          </p>

          <p className="mt-1 text-sm text-slate-600">
            Open Monday – Saturday, 7:00 AM – 7:30 PM ·
            Pay physically at the counter upon collection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-600">
          <Link href="/" className="whitespace-nowrap hover:text-slate-900">
            Menu
          </Link>

          <Link href="/cart" className="whitespace-nowrap hover:text-slate-900">
            Cart
          </Link>

          <Link href="/orders" className="whitespace-nowrap hover:text-slate-900">
            Track Orders
          </Link>

          <Link
            href="/staff/dashboard"
            className="whitespace-nowrap hover:text-slate-900"
          >
            Staff Portal
          </Link>
        </div>

      </div>
    </footer>
  );
}

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export type KpiTone = "emerald" | "amber" | "sky" | "slate" | "rose";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: KpiTone;
  href?: string;
}

const TONE_STYLES: Record<KpiTone, string> = {
  emerald: "border-emerald-200/80 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200/80 bg-amber-50 text-amber-700",
  sky: "border-sky-200/80 bg-sky-50 text-sky-700",
  slate: "border-slate-200 bg-slate-100 text-slate-600",
  rose: "border-rose-200/80 bg-rose-50 text-rose-700",
};

export function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = "slate",
  href,
}: KpiCardProps) {
  const iconClasses = TONE_STYLES[tone];

  const cardBody = (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconClasses}`}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div>
        <p className="font-mono-tabular text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
          {value}
        </p>

        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>
  );

  const baseClasses =
    "block h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-xs";

  if (href) {
    return (
      <Link
        href={href}
        className={`${baseClasses} transition-colors hover:border-emerald-300 hover:bg-slate-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2`}
      >
        {cardBody}
      </Link>
    );
  }

  return <div className={baseClasses}>{cardBody}</div>;
}

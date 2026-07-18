"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/admin-actions";

const links = [
  { href: "/owner", label: "Dashboard" },
  { href: "/owner/calendar", label: "Calendar" },
  { href: "/owner/bookings", label: "Bookings" },
  { href: "/owner/pricing", label: "Pricing" },
  { href: "/owner/reports", label: "Reports" },
];

export function AdminNav({ username }: { username: string }) {
  const pathname = usePathname();
  return (
    <header className="border-b border-[var(--border)] bg-[rgba(11,17,32,0.8)] backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-1 sm:gap-3 overflow-x-auto">
          <Link href="/owner" className="flex items-center gap-2 mr-2 shrink-0">
            <span className="grid place-items-center w-7 h-7 rounded-lg bg-brand text-[#05230f] font-black text-sm">
              V
            </span>
            <span className="font-bold hidden sm:inline">ValarHub</span>
          </Link>
          {links.map((l) => {
            const active = l.href === "/owner" ? pathname === "/owner" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${
                  active ? "bg-brand text-[#05230f] font-semibold" : "text-muted hover:text-foreground"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-muted hidden sm:inline">{username}</span>
          <form action={logoutAction}>
            <button className="text-sm text-muted hover:text-[var(--danger)]">Logout</button>
          </form>
        </div>
      </div>
    </header>
  );
}

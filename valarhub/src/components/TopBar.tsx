"use client";

import Link from "next/link";
import { useLang } from "./LangProvider";
import { LANGS } from "@/lib/i18n";

export function TopBar({ showLinks = true }: { showLinks?: boolean }) {
  const { lang, setLang, t } = useLang();
  return (
    <header className="sticky top-0 z-30 backdrop-blur border-b border-[var(--border)] bg-[rgba(11,17,32,0.75)]">
      <div className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand text-[#05230f] font-black">
            V
          </span>
          <span className="font-extrabold text-lg tracking-tight">
            {t("brand")}
            <span className="ml-2 text-xs font-medium text-muted hidden sm:inline">
              {t("tagline")}
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {showLinks && (
            <Link href="/my-bookings" className="text-sm text-muted hover:text-foreground px-2 hidden sm:inline">
              {t("my_bookings")}
            </Link>
          )}
          <div className="flex items-center rounded-lg border border-[var(--border)] overflow-hidden text-sm">
            {LANGS.map((l) => (
              <button
                key={l.key}
                onClick={() => setLang(l.key)}
                className={`px-3 py-1.5 transition ${
                  lang === l.key ? "bg-brand text-[#05230f] font-semibold" : "text-muted"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

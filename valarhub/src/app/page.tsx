"use client";

import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { useLang } from "@/components/LangProvider";
import { VENUE } from "@/lib/config";

export default function Home() {
  const { t } = useLang();

  const facilities: { key: Parameters<typeof t>[0]; icon: string }[] = [
    { key: "facility_floodlights", icon: "💡" },
    { key: "facility_parking", icon: "🅿️" },
    { key: "facility_washroom", icon: "🚻" },
    { key: "facility_equipment", icon: "🏏" },
    { key: "facility_seating", icon: "🪑" },
    { key: "facility_water", icon: "💧" },
  ];

  return (
    <div>
      <TopBar />
      <main className="mx-auto max-w-5xl px-4 pb-20">
        {/* Hero */}
        <section className="pt-10 sm:pt-16">
          <div className="chip bg-[var(--brand-soft)] text-brand mb-4">
            ● {t("hours")}
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05]">
            {t("brand")}
            <span className="block text-brand">{t("tagline")}</span>
          </h1>
          <p className="mt-4 text-muted max-w-xl text-lg">
            {t("cricket")} & {t("football")} — {VENUE.city}, {VENUE.state}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/book" className="btn btn-primary text-lg">
              {t("book_now")} →
            </Link>
            <Link href="/my-bookings" className="btn btn-ghost">
              {t("my_bookings")}
            </Link>
          </div>
        </section>

        {/* Sport cards */}
        <section className="mt-12 grid sm:grid-cols-2 gap-4">
          {[
            { sport: "FOOTBALL", label: t("football"), emoji: "⚽", desc: "5v5 / 7v7" },
            { sport: "CRICKET", label: t("cricket"), emoji: "🏏", desc: "Box cricket" },
          ].map((s) => (
            <Link
              key={s.sport}
              href={`/book?sport=${s.sport}`}
              className="card p-6 hover:border-brand transition group"
            >
              <div className="text-4xl">{s.emoji}</div>
              <div className="mt-3 text-xl font-bold">{s.label}</div>
              <div className="text-muted text-sm">{s.desc}</div>
              <div className="mt-4 text-brand text-sm font-semibold opacity-0 group-hover:opacity-100 transition">
                {t("book_a_slot")} →
              </div>
            </Link>
          ))}
        </section>

        {/* Facilities */}
        <section className="mt-12">
          <h2 className="text-lg font-bold mb-4">{t("facilities")}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {facilities.map((f) => (
              <div key={f.key} className="card px-4 py-3 flex items-center gap-3">
                <span className="text-2xl">{f.icon}</span>
                <span className="font-medium">{t(f.key)}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Info */}
        <section className="mt-12 card p-6">
          <h2 className="text-lg font-bold mb-2">{t("contact")}</h2>
          <p className="text-muted">
            {VENUE.name}, {VENUE.city}, {VENUE.state}, {VENUE.country}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              className="btn btn-ghost"
              href={VENUE ? "https://maps.google.com/?q=Tirunelveli+box+turf" : "#"}
              target="_blank"
              rel="noreferrer"
            >
              📍 {t("directions")}
            </a>
          </div>
        </section>

        <footer className="mt-16 text-center text-sm text-muted">
          <div className="flex justify-center gap-4">
            <Link href="/owner/login" className="hover:text-foreground">
              {t("owner_login")}
            </Link>
            <Link href="/staff" className="hover:text-foreground">
              {t("staff")}
            </Link>
          </div>
          <p className="mt-4">© {new Date().getFullYear()} {t("brand")}</p>
        </footer>
      </main>
    </div>
  );
}

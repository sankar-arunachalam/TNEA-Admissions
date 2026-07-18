import { NextRequest, NextResponse } from "next/server";
import { getAvailability, purgeExpiredHolds } from "@/lib/availability";
import { getGround } from "@/lib/venue";
import { todayISO } from "@/lib/time";
import type { Sport } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") ?? todayISO();
  const sportParam = (searchParams.get("sport") ?? "FOOTBALL").toUpperCase();
  const sport = (["CRICKET", "FOOTBALL"].includes(sportParam) ? sportParam : "FOOTBALL") as Sport;

  await purgeExpiredHolds();
  const ground = await getGround();
  const slots = await getAvailability(ground.id, date, sport);

  return NextResponse.json({ groundId: ground.id, date, sport, slots });
}

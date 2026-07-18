import { NextRequest, NextResponse } from "next/server";
import { createHold, SlotUnavailableError } from "@/lib/booking";
import { getGround } from "@/lib/venue";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const date = String(body.date ?? "");
  const hour = Number(body.hour);
  if (!date || Number.isNaN(hour)) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const ground = await getGround();
  try {
    const { token, expiresAt } = await createHold(ground.id, date, hour);
    return NextResponse.json({ token, expiresAt, groundId: ground.id });
  } catch (e) {
    if (e instanceof SlotUnavailableError) {
      return NextResponse.json({ error: "SLOT_UNAVAILABLE" }, { status: 409 });
    }
    throw e;
  }
}

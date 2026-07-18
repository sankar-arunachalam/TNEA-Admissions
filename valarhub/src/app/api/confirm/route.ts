import { NextRequest, NextResponse } from "next/server";
import { resolvePayChoice, type PayChoice } from "@/lib/pricing";
import { getGateway } from "@/lib/payments";
import {
  confirmBookingFromHold,
  sendBookingConfirmation,
  SlotUnavailableError,
  HoldInvalidError,
} from "@/lib/booking";
import { getGround } from "@/lib/venue";
import type { Sport } from "@prisma/client";

function normalizePhone(p: string): string {
  return p.replace(/[^\d]/g, "").slice(-10);
}

// Verify the payment (when applicable) and create the confirmed booking.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token ?? "");
  const date = String(body.date ?? "");
  const hour = Number(body.hour);
  const sport = String(body.sport ?? "").toUpperCase() as Sport;
  const choice = String(body.payChoice ?? "full") as PayChoice;
  const name = String(body.name ?? "");
  const phone = normalizePhone(String(body.phone ?? ""));

  if (!token || !date || Number.isNaN(hour) || !["CRICKET", "FOOTBALL"].includes(sport)) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }
  if (phone.length !== 10) {
    return NextResponse.json({ error: "INVALID_PHONE" }, { status: 400 });
  }

  const res = await resolvePayChoice(sport, date, hour, choice);
  if (!res.valid) {
    return NextResponse.json({ error: "INVALID_PAYMENT_CHOICE" }, { status: 400 });
  }

  // Verify the payment against the gateway when money is due now.
  if (res.paidNow > 0) {
    const gateway = getGateway();
    const ok = await gateway.verifyPayment({
      orderId: String(body.orderId ?? ""),
      paymentId: String(body.paymentId ?? ""),
      signature: body.signature ? String(body.signature) : undefined,
    });
    if (!ok) {
      return NextResponse.json({ error: "PAYMENT_VERIFICATION_FAILED" }, { status: 402 });
    }
  }

  const ground = await getGround();
  try {
    const booking = await confirmBookingFromHold({
      token,
      groundId: ground.id,
      date,
      hour,
      sport,
      customerName: name,
      customerPhone: phone,
      paymentMode: res.paymentMode,
      paidNow: res.paidNow,
    });
    await sendBookingConfirmation(booking.id);
    return NextResponse.json({ reference: booking.reference });
  } catch (e) {
    if (e instanceof HoldInvalidError) {
      return NextResponse.json({ error: "HOLD_EXPIRED" }, { status: 410 });
    }
    if (e instanceof SlotUnavailableError) {
      return NextResponse.json({ error: "SLOT_UNAVAILABLE" }, { status: 409 });
    }
    throw e;
  }
}

import { NextRequest, NextResponse } from "next/server";
import { resolvePayChoice, type PayChoice } from "@/lib/pricing";
import { getGateway } from "@/lib/payments";
import { bookingRef } from "@/lib/ref";
import type { Sport } from "@prisma/client";

function normalizePhone(p: string): string {
  return p.replace(/[^\d]/g, "").slice(-10);
}

// Create a payment order for the amount payable now. If nothing is payable
// (pay-at-venue), returns paidNow: 0 and no order — the client proceeds to confirm.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const date = String(body.date ?? "");
  const hour = Number(body.hour);
  const sport = String(body.sport ?? "").toUpperCase() as Sport;
  const choice = String(body.payChoice ?? "full") as PayChoice;
  const phone = normalizePhone(String(body.phone ?? ""));
  const name = String(body.name ?? "");

  if (!date || Number.isNaN(hour) || !["CRICKET", "FOOTBALL"].includes(sport)) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const res = await resolvePayChoice(sport, date, hour, choice);
  if (!res.valid) {
    return NextResponse.json({ error: "INVALID_PAYMENT_CHOICE" }, { status: 400 });
  }

  const reference = bookingRef();

  if (res.paidNow <= 0) {
    return NextResponse.json({
      paidNow: 0,
      price: res.price,
      paymentMode: res.paymentMode,
      reference,
    });
  }

  const gateway = getGateway();
  const order = await gateway.createOrder({
    amount: res.paidNow,
    reference,
    customerPhone: phone,
    customerName: name,
  });

  return NextResponse.json({
    paidNow: res.paidNow,
    price: res.price,
    paymentMode: res.paymentMode,
    reference,
    order,
  });
}

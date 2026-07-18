import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { mockSignature } from "@/lib/payments/mock";
import { PAYMENT_GATEWAY } from "@/lib/config";

// Simulates the payment provider completing a payment and returning a signed
// result. Only available when the mock gateway is active. In production the
// real gateway SDK returns paymentId + signature to the client.
export async function POST(req: NextRequest) {
  if (PAYMENT_GATEWAY !== "mock") {
    return NextResponse.json({ error: "MOCK_DISABLED" }, { status: 400 });
  }
  const body = await req.json().catch(() => ({}));
  const orderId = String(body.orderId ?? "");
  if (!orderId) return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });

  const paymentId = `pay_mock_${randomBytes(8).toString("hex")}`;
  const signature = mockSignature(orderId, paymentId);
  return NextResponse.json({ paymentId, signature });
}

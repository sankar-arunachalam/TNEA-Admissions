import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cancelBooking } from "@/lib/booking";
import { canCustomerCancel, refundFor } from "@/lib/policy";

function normalizePhone(p: string): string {
  return p.replace(/[^\d]/g, "").slice(-10);
}

// Customer-initiated cancellation. Requires the booking's phone number as a
// lightweight ownership check, and applies the cancellation policy.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ ref: string }> },
) {
  const { ref } = await params;
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(String(body.phone ?? ""));

  const booking = await prisma.booking.findUnique({
    where: { reference: ref },
    include: { customer: true },
  });
  if (!booking) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (booking.customer?.phone !== phone) {
    return NextResponse.json({ error: "NOT_AUTHORIZED" }, { status: 403 });
  }
  if (booking.status !== "CONFIRMED") {
    return NextResponse.json({ error: "NOT_CANCELLABLE" }, { status: 409 });
  }
  if (!canCustomerCancel(booking.date, booking.startHour)) {
    return NextResponse.json({ error: "SLOT_STARTED" }, { status: 409 });
  }

  const refund = refundFor(booking.amountPaid, booking.date, booking.startHour);
  const result = await cancelBooking(booking.id, refund, "Customer cancellation", "customer");
  return NextResponse.json({ ok: true, refund: result.refund });
}

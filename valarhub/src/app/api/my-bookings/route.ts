import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function normalizePhone(p: string): string {
  return p.replace(/[^\d]/g, "").slice(-10);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(String(body.phone ?? ""));
  if (phone.length !== 10) {
    return NextResponse.json({ error: "INVALID_PHONE" }, { status: 400 });
  }

  const customer = await prisma.customer.findUnique({ where: { phone } });
  if (!customer) return NextResponse.json({ bookings: [] });

  const bookings = await prisma.booking.findMany({
    where: { customerId: customer.id },
    orderBy: [{ date: "desc" }, { startHour: "desc" }],
    take: 50,
  });

  return NextResponse.json({
    bookings: bookings.map((b) => ({
      reference: b.reference,
      date: b.date,
      startHour: b.startHour,
      endHour: b.endHour,
      sport: b.sport,
      status: b.status,
      paymentStatus: b.paymentStatus,
      amount: b.amount,
      amountPaid: b.amountPaid,
    })),
  });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ ref: string }> },
) {
  const { ref } = await params;
  const booking = await prisma.booking.findUnique({
    where: { reference: ref },
    include: { customer: true },
  });
  if (!booking) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  return NextResponse.json({
    reference: booking.reference,
    date: booking.date,
    startHour: booking.startHour,
    endHour: booking.endHour,
    sport: booking.sport,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    amount: booking.amount,
    amountPaid: booking.amountPaid,
    customerName: booking.customer?.name ?? null,
    customerPhone: booking.customer?.phone ?? null,
  });
}

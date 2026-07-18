import { prisma } from "./prisma";
import { HOLD_MINUTES } from "./config";
import { bookingRef, randomToken } from "./ref";
import { resolvePrice, computeAdvance } from "./pricing";
import { logNotification } from "./notify";
import { formatSlot, prettyDate } from "./time";
import { formatINR } from "./money";
import type {
  Sport,
  PaymentMode,
  BookingSource,
  PaymentMethod,
  Prisma,
} from "@prisma/client";

function slotKey(date: string, hour: number) {
  return `${date}#${hour}`;
}

export class SlotUnavailableError extends Error {
  constructor() {
    super("SLOT_UNAVAILABLE");
  }
}
export class HoldInvalidError extends Error {
  constructor() {
    super("HOLD_INVALID");
  }
}

async function activeBookingExists(
  tx: Prisma.TransactionClient,
  groundId: string,
  date: string,
  hour: number,
): Promise<boolean> {
  const existing = await tx.booking.findFirst({
    where: {
      groundId,
      activeSlotKey: slotKey(date, hour),
      status: { in: ["CONFIRMED", "COMPLETED", "NO_SHOW", "BLOCKED"] },
    },
    select: { id: true },
  });
  return !!existing;
}

// Place a temporary hold on a slot while the customer completes payment.
export async function createHold(groundId: string, date: string, hour: number) {
  await prisma.slotHold.deleteMany({ where: { expiresAt: { lte: new Date() } } });

  if (await activeBookingExists(prisma, groundId, date, hour)) {
    throw new SlotUnavailableError();
  }

  const token = randomToken();
  const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000);
  try {
    await prisma.slotHold.create({
      data: { groundId, date, startHour: hour, token, expiresAt },
    });
  } catch {
    // Unique violation => someone already holds this slot.
    throw new SlotUnavailableError();
  }
  return { token, expiresAt };
}

export type ConfirmInput = {
  token: string;
  groundId: string;
  date: string;
  hour: number;
  sport: Sport;
  customerName: string;
  customerPhone: string;
  paymentMode: PaymentMode;
  paymentMethod?: PaymentMethod;
  paidNow: number;
};

// Confirm a booking from a valid hold. Runs in a transaction so the
// slot check + booking creation + hold removal are atomic.
export async function confirmBookingFromHold(input: ConfirmInput) {
  const priced = await resolvePrice(input.sport, input.date, input.hour);
  const price = priced.price;

  return prisma.$transaction(async (tx) => {
    const hold = await tx.slotHold.findUnique({ where: { token: input.token } });
    if (
      !hold ||
      hold.groundId !== input.groundId ||
      hold.date !== input.date ||
      hold.startHour !== input.hour ||
      hold.expiresAt.getTime() <= Date.now()
    ) {
      throw new HoldInvalidError();
    }

    if (await activeBookingExists(tx, input.groundId, input.date, input.hour)) {
      throw new SlotUnavailableError();
    }

    const customer = await tx.customer.upsert({
      where: { phone: input.customerPhone },
      update: { name: input.customerName || undefined },
      create: { phone: input.customerPhone, name: input.customerName || null },
    });

    const paidNow = Math.max(0, Math.min(price, input.paidNow));
    const paymentStatus =
      paidNow >= price ? "PAID" : paidNow > 0 ? "PARTIALLY_PAID" : "PENDING";

    const booking = await tx.booking.create({
      data: {
        reference: bookingRef(),
        groundId: input.groundId,
        customerId: customer.id,
        sport: input.sport,
        date: input.date,
        startHour: input.hour,
        endHour: input.hour + 1,
        status: "CONFIRMED",
        source: "ONLINE",
        paymentStatus,
        paymentMode: input.paymentMode,
        amount: price,
        amountPaid: paidNow,
        activeSlotKey: slotKey(input.date, input.hour),
      },
    });

    if (paidNow > 0) {
      await tx.payment.create({
        data: {
          bookingId: booking.id,
          method: input.paymentMethod ?? "ONLINE",
          amount: paidNow,
          status: "PAID",
          gateway: process.env.PAYMENT_GATEWAY ?? "mock",
        },
      });
    }

    await tx.slotHold.delete({ where: { id: hold.id } }).catch(() => {});

    await tx.auditEvent.create({
      data: {
        actor: "customer",
        action: "BOOKING_CONFIRMED",
        detail: `${booking.reference} ${input.date} ${input.hour}:00 ${input.sport}`,
      },
    });

    return booking;
  });
}

// Owner/staff booking (walk-in, phone, or maintenance block) — no hold required.
export type DirectInput = {
  groundId: string;
  date: string;
  hour: number;
  sport: Sport | null;
  customerName?: string;
  customerPhone?: string;
  source: BookingSource;
  block?: boolean;
  amount?: number;
  amountPaid?: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
  actor: string;
};

export async function createDirectBooking(input: DirectInput) {
  return prisma.$transaction(async (tx) => {
    if (await activeBookingExists(tx, input.groundId, input.date, input.hour)) {
      throw new SlotUnavailableError();
    }

    let customerId: string | undefined;
    if (!input.block && input.customerPhone) {
      const customer = await tx.customer.upsert({
        where: { phone: input.customerPhone },
        update: { name: input.customerName || undefined },
        create: { phone: input.customerPhone, name: input.customerName || null },
      });
      customerId = customer.id;
    }

    const amount = input.block ? 0 : input.amount ?? 0;
    const amountPaid = input.block ? 0 : input.amountPaid ?? 0;
    const paymentStatus = input.block
      ? "PENDING"
      : amountPaid >= amount && amount > 0
        ? "PAID"
        : amountPaid > 0
          ? "PARTIALLY_PAID"
          : "PENDING";

    const booking = await tx.booking.create({
      data: {
        reference: bookingRef(),
        groundId: input.groundId,
        customerId,
        sport: input.block ? null : input.sport,
        date: input.date,
        startHour: input.hour,
        endHour: input.hour + 1,
        status: input.block ? "BLOCKED" : "CONFIRMED",
        source: input.source,
        paymentStatus,
        amount,
        amountPaid,
        notes: input.notes,
        activeSlotKey: slotKey(input.date, input.hour),
      },
    });

    if (!input.block && amountPaid > 0) {
      await tx.payment.create({
        data: {
          bookingId: booking.id,
          method: input.paymentMethod ?? "CASH",
          amount: amountPaid,
          status: "PAID",
          gateway: "counter",
        },
      });
    }

    await tx.auditEvent.create({
      data: {
        actor: input.actor,
        action: input.block ? "SLOT_BLOCKED" : "BOOKING_CREATED",
        detail: `${booking.reference} ${input.date} ${input.hour}:00 ${input.source}`,
      },
    });

    return booking;
  });
}

export async function collectBalance(
  bookingId: string,
  amount: number,
  method: PaymentMethod,
  actor: string,
) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new Error("NOT_FOUND");
    const newPaid = Math.min(booking.amount, booking.amountPaid + amount);
    const paid = newPaid - booking.amountPaid;
    if (paid <= 0) return booking;

    await tx.payment.create({
      data: { bookingId, method, amount: paid, status: "PAID", gateway: "counter" },
    });
    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: {
        amountPaid: newPaid,
        paymentStatus: newPaid >= booking.amount ? "PAID" : "PARTIALLY_PAID",
      },
    });
    await tx.auditEvent.create({
      data: { actor, action: "BALANCE_COLLECTED", detail: `${booking.reference} +${paid}` },
    });
    return updated;
  });
}

export async function checkInBooking(bookingId: string, actor: string) {
  const b = await prisma.booking.update({
    where: { id: bookingId },
    data: { checkedInAt: new Date() },
  });
  await prisma.auditEvent.create({
    data: { actor, action: "CHECKED_IN", detail: b.reference },
  });
  return b;
}

export async function setBookingStatus(
  bookingId: string,
  status: "COMPLETED" | "NO_SHOW",
  actor: string,
) {
  const b = await prisma.booking.update({ where: { id: bookingId }, data: { status } });
  await prisma.auditEvent.create({
    data: { actor, action: status, detail: b.reference },
  });
  return b;
}

export type CancelResult = { refund: number };

// Cancel a booking, freeing the slot (activeSlotKey -> null) and optionally
// recording a refund based on the provided amount.
export async function cancelBooking(
  bookingId: string,
  refundAmount: number,
  reason: string,
  actor: string,
): Promise<CancelResult> {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new Error("NOT_FOUND");

    const refund = Math.max(0, Math.min(booking.amountPaid, refundAmount));
    await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: "CANCELLED",
        activeSlotKey: null,
        paymentStatus:
          refund <= 0
            ? booking.paymentStatus
            : refund >= booking.amountPaid
              ? "REFUNDED"
              : "PARTIALLY_REFUNDED",
      },
    });
    if (refund > 0) {
      await tx.refund.create({
        data: { bookingId, amount: refund, reason },
      });
    }
    await tx.auditEvent.create({
      data: { actor, action: "CANCELLED", detail: `${booking.reference} refund ${refund}` },
    });
    return { refund };
  });
}

// Compose and log a booking confirmation notification (WhatsApp/SMS stub).
export async function sendBookingConfirmation(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true },
  });
  if (!booking || !booking.customer) return;
  const body =
    `ValarHub booking confirmed ✅\n` +
    `Ref: ${booking.reference}\n` +
    `${prettyDate(booking.date)} • ${formatSlot(booking.startHour)}\n` +
    `Sport: ${booking.sport}\n` +
    `Paid: ${formatINR(booking.amountPaid)} / ${formatINR(booking.amount)}` +
    (booking.amountPaid < booking.amount
      ? `\nBalance at venue: ${formatINR(booking.amount - booking.amountPaid)}`
      : "");
  await logNotification("whatsapp", booking.customer.phone, "booking_confirmed", body);
}

export { computeAdvance };

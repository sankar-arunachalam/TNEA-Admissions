"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { login, logout, requireRole } from "@/lib/auth";
import {
  createDirectBooking,
  cancelBooking,
  collectBalance,
  checkInBooking,
  setBookingStatus,
  SlotUnavailableError,
} from "@/lib/booking";
import { getGround } from "@/lib/venue";
import { prisma } from "@/lib/prisma";
import type { Sport, PaymentMethod, DayType, PaymentMode } from "@prisma/client";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/owner");
  const session = await login(username, password);
  if (!session) redirect(`/owner/login?e=1&next=${encodeURIComponent(next)}`);
  redirect(next);
}

export async function logoutAction() {
  await logout();
  redirect("/owner/login");
}

async function actorOrThrow(roles: ("OWNER" | "STAFF")[]) {
  const s = await requireRole(roles);
  if (!s) throw new Error("UNAUTHORIZED");
  return s.username;
}

export async function ownerBookingAction(formData: FormData) {
  const actor = await actorOrThrow(["OWNER", "STAFF"]);
  const ground = await getGround();
  const date = String(formData.get("date"));
  const hour = Number(formData.get("hour"));
  const kind = String(formData.get("kind")); // "booking" | "block"
  const path = String(formData.get("path") ?? "/owner/calendar");

  try {
    if (kind === "block") {
      await createDirectBooking({
        groundId: ground.id,
        date,
        hour,
        sport: null,
        source: "OWNER_BLOCK",
        block: true,
        notes: String(formData.get("notes") ?? ""),
        actor,
      });
    } else {
      const amount = Number(formData.get("amount") ?? 0);
      const amountPaid = Number(formData.get("amountPaid") ?? 0);
      await createDirectBooking({
        groundId: ground.id,
        date,
        hour,
        sport: String(formData.get("sport")) as Sport,
        customerName: String(formData.get("name") ?? ""),
        customerPhone: String(formData.get("phone") ?? "").replace(/\D/g, "").slice(-10),
        source: (String(formData.get("source") ?? "WALK_IN")) as "WALK_IN" | "PHONE",
        amount,
        amountPaid,
        paymentMethod: (String(formData.get("method") ?? "CASH")) as PaymentMethod,
        notes: String(formData.get("notes") ?? ""),
        actor,
      });
    }
  } catch (e) {
    if (e instanceof SlotUnavailableError) {
      redirect(`${path}?date=${date}&e=slot`);
    }
    throw e;
  }
  revalidatePath(path);
  redirect(`${path}?date=${date}`);
}

export async function cancelBookingAction(formData: FormData) {
  const actor = await actorOrThrow(["OWNER"]);
  const id = String(formData.get("id"));
  const refund = Number(formData.get("refund") ?? 0);
  const path = String(formData.get("path") ?? "/owner/bookings");
  await cancelBooking(id, refund, "Owner cancellation", actor);
  revalidatePath(path);
  redirect(path);
}

export async function collectBalanceAction(formData: FormData) {
  const actor = await actorOrThrow(["OWNER", "STAFF"]);
  const id = String(formData.get("id"));
  const amount = Number(formData.get("amount") ?? 0);
  const method = (String(formData.get("method") ?? "CASH")) as PaymentMethod;
  const path = String(formData.get("path") ?? "/staff");
  await collectBalance(id, amount, method, actor);
  revalidatePath(path);
  redirect(path);
}

export async function checkInAction(formData: FormData) {
  const actor = await actorOrThrow(["OWNER", "STAFF"]);
  const id = String(formData.get("id"));
  const path = String(formData.get("path") ?? "/staff");
  await checkInBooking(id, actor);
  revalidatePath(path);
  redirect(path);
}

export async function statusAction(formData: FormData) {
  const actor = await actorOrThrow(["OWNER", "STAFF"]);
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as "COMPLETED" | "NO_SHOW";
  const path = String(formData.get("path") ?? "/staff");
  await setBookingStatus(id, status, actor);
  revalidatePath(path);
  redirect(path);
}

export async function savePricingAction(formData: FormData) {
  await actorOrThrow(["OWNER"]);
  const id = String(formData.get("id") ?? "");
  const data = {
    sport: String(formData.get("sport")) as Sport,
    dayType: String(formData.get("dayType")) as DayType,
    startHour: Number(formData.get("startHour")),
    endHour: Number(formData.get("endHour")),
    price: Number(formData.get("price")),
    paymentMode: String(formData.get("paymentMode")) as PaymentMode,
    advanceValue: Number(formData.get("advanceValue") ?? 0),
    label: String(formData.get("label") ?? "") || null,
    active: formData.get("active") === "on",
  };
  if (id) {
    await prisma.pricingRule.update({ where: { id }, data });
  } else {
    await prisma.pricingRule.create({ data });
  }
  revalidatePath("/owner/pricing");
  redirect("/owner/pricing");
}

export async function deletePricingAction(formData: FormData) {
  await actorOrThrow(["OWNER"]);
  const id = String(formData.get("id"));
  await prisma.pricingRule.delete({ where: { id } });
  revalidatePath("/owner/pricing");
  redirect("/owner/pricing");
}

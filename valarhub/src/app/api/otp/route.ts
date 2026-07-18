import { NextRequest, NextResponse } from "next/server";
import { sendOtp, verifyOtp } from "@/lib/otp";

function normalizePhone(p: string): string {
  return p.replace(/[^\d]/g, "").slice(-10);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = body.action as string;
  const phone = normalizePhone(String(body.phone ?? ""));

  if (phone.length !== 10) {
    return NextResponse.json({ error: "INVALID_PHONE" }, { status: 400 });
  }

  if (action === "send") {
    const { devCode } = await sendOtp(phone);
    return NextResponse.json({ ok: true, devCode });
  }

  if (action === "verify") {
    const ok = verifyOtp(phone, String(body.code ?? ""));
    return NextResponse.json({ ok });
  }

  return NextResponse.json({ error: "UNKNOWN_ACTION" }, { status: 400 });
}

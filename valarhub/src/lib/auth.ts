import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { StaffRole } from "@prisma/client";

const COOKIE = "vh_session";
const MAX_AGE = 60 * 60 * 12; // 12h

export function hashPassword(pw: string): string {
  return createHash("sha256").update(pw).digest("hex");
}

function secret(): string {
  return process.env.SESSION_SECRET ?? "dev-only-change-me";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export type Session = { uid: string; username: string; role: StaffRole };

function encode(s: Session): string {
  const payload = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decode(token: string): Session | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  try {
    if (
      sig.length !== expected.length ||
      !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return null;
    }
    return JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
  } catch {
    return null;
  }
}

export async function login(username: string, password: string): Promise<Session | null> {
  const user = await prisma.staffUser.findUnique({ where: { username } });
  if (!user || !user.active) return null;
  if (user.passHash !== hashPassword(password)) return null;
  const session: Session = { uid: user.id, username: user.username, role: user.role };
  const jar = await cookies();
  jar.set(COOKIE, encode(session), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
  return session;
}

export async function logout() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  return decode(token);
}

export async function requireRole(roles: StaffRole[]): Promise<Session | null> {
  const s = await getSession();
  if (!s) return null;
  if (!roles.includes(s.role)) return null;
  return s;
}

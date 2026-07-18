import Link from "next/link";
import { loginAction } from "@/app/admin-actions";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function OwnerLogin({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  if (session) redirect(sp.next ?? "/owner");

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="card p-8 w-full max-w-sm">
        <Link href="/" className="flex items-center gap-2 mb-6">
          <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand text-[#05230f] font-black">
            V
          </span>
          <span className="font-extrabold text-lg">ValarHub Admin</span>
        </Link>
        {sp.e && (
          <div className="text-[var(--danger)] text-sm mb-3">Invalid credentials.</div>
        )}
        <form action={loginAction} className="space-y-3">
          <input type="hidden" name="next" value={sp.next ?? "/owner"} />
          <div>
            <label className="text-sm text-muted">Username</label>
            <input name="username" className="input mt-1" autoComplete="username" required />
          </div>
          <div>
            <label className="text-sm text-muted">Password</label>
            <input
              name="password"
              type="password"
              className="input mt-1"
              autoComplete="current-password"
              required
            />
          </div>
          <button className="btn btn-primary w-full" type="submit">
            Sign in
          </button>
        </form>
        <p className="text-xs text-muted mt-4">
          Demo: owner / valarhub123 · staff / staff123
        </p>
      </div>
    </div>
  );
}

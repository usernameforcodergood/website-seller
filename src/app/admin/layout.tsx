import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/login/actions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-4 text-sm">
          <Link href="/admin" className="font-semibold tracking-tight">
            Shop Finder
          </Link>
          <Link href="/admin/leads" className="text-zinc-400 hover:text-zinc-100">
            Leads
          </Link>
          <form action={logout} className="ml-auto">
            <button type="submit" className="text-zinc-400 hover:text-zinc-100">
              Sign out
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}

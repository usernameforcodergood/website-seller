import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-950 p-8 text-zinc-100">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Website Seller</h1>
        <p className="mt-3 text-zinc-400">
          Find local businesses with no website, build them a demo, and pitch it.
        </p>
        <Link
          href="/admin"
          className="mt-8 inline-block rounded-lg bg-emerald-500 px-5 py-2.5 font-medium text-zinc-950 hover:bg-emerald-400"
        >
          Open dashboard
        </Link>
      </div>
    </main>
  );
}

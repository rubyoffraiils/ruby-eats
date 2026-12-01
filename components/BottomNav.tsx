import Link from "next/link";

export function BottomNav({ active }: { active?: "ideas" | "pantry" }) {
  return (
    <>
      {/* keeps page content clear of the nav */}
      <div className="h-28" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto max-w-md">
        <svg className="block w-full" height="22" viewBox="0 0 390 22" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 16C90 2 160 2 230 10S350 18 390 8V22H0z" fill="var(--sage)" />
          <path d="M0 16C90 2 160 2 230 10S350 18 390 8" fill="none" stroke="var(--ink)" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
        </svg>
        <nav
          className="pointer-events-auto flex items-center justify-around bg-sage pt-1"
          style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
        >
          <Link
            href="/"
            className={`flex min-h-11 min-w-16 flex-col items-center justify-center text-xs ${active === "ideas" ? "font-bold" : "font-semibold"}`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill={active === "ideas" ? "var(--paper)" : "none"} stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 11h16a8 8 0 0 1-16 0z" />
              <path d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4" fill="none" />
            </svg>
            ideas
          </Link>
          <Link
            href="/new"
            aria-label="Add an idea"
            className="-mt-7 flex h-[54px] w-[54px] items-center justify-center rounded-full border-[1.3px] border-ink bg-pink"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
          <Link
            href="/pantry"
            className={`flex min-h-11 min-w-16 flex-col items-center justify-center text-xs ${active === "pantry" ? "font-bold" : "font-semibold"}`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill={active === "pantry" ? "var(--paper)" : "none"} stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="3" width="14" height="18" rx="3" />
              <path d="M5 10h14M9 6.5h2M9 14h2" fill="none" />
            </svg>
            pantry
          </Link>
        </nav>
      </div>
    </>
  );
}

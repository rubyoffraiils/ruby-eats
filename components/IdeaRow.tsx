import type { ReactNode } from "react";
import Link from "next/link";
import { FoodIcon, tintFor } from "@/components/FoodIcon";
import type { Idea } from "@/lib/types";

export function Thumb({ idea, url, size = 52 }: { idea: Idea; url?: string; size?: number }) {
  return (
    <span
      className="flex flex-none items-center justify-center overflow-hidden rounded-[14px] border-[1.3px] border-ink"
      style={{ width: size, height: size, background: url ? "var(--paper)" : tintFor(idea.id) }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed Supabase links change hourly
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <FoodIcon name={idea.icon} size={Math.round(size * 0.65)} />
      )}
    </span>
  );
}

export function statusLabel(idea: Idea): string {
  if (idea.status === "try") return "to try";
  return idea.times_made > 0 ? `made ${idea.times_made}×` : "made it";
}

/** One notebook row: picture, name, ingredients (matching ones highlighted), status. */
export function IdeaRow({
  idea,
  url,
  highlight = () => false,
  sub,
}: {
  idea: Idea;
  url?: string;
  highlight?: (ingredient: string) => boolean;
  sub?: ReactNode;
}) {
  const sorted = [...idea.ingredients].sort((a, b) => Number(highlight(b)) - Number(highlight(a)));
  return (
    <Link href={`/idea/${idea.id}`} className="dashed-b flex items-center gap-3.5 py-3.5">
      <Thumb idea={idea} url={url} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-bold">{idea.name}</span>
        <span className="mt-0.5 block truncate text-[13px] text-muted">
          {sub ??
            (sorted.length === 0
              ? "no ingredients yet"
              : sorted.map((ing, i) => (
                  <span key={ing}>
                    {i > 0 && " · "}
                    {highlight(ing) ? <span className="hl">{ing}</span> : ing}
                  </span>
                )))}
        </span>
      </span>
      <span className={`flex-none text-xs font-semibold ${idea.status === "made" ? "text-good" : "text-muted"}`}>
        {statusLabel(idea)}
      </span>
    </Link>
  );
}

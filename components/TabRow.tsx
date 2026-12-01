"use client";

import Link from "next/link";
import type { Folder, Idea } from "@/lib/types";

/** Home screen: "everything" plus your 4 fullest recipe-box tabs, and a way into the whole box. */
export function TabRow({
  folders,
  ideas,
  selected,
  onSelect,
}: {
  folders: Folder[];
  ideas: Idea[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const count = (id: string) => ideas.filter((i) => i.folder_ids.includes(id)).length;
  // only tabs with something filed in them, fullest first, so the row stays short
  const shown = folders
    .filter((f) => count(f.id) > 0)
    .sort((a, b) => count(b.id) - count(a.id) || a.name.localeCompare(b.name))
    .slice(0, 4);
  const picked = folders.find((f) => f.id === selected);
  if (picked && !shown.some((f) => f.id === picked.id)) shown.push(picked);

  const chip = "flex h-9 items-center rounded-full border-[1.3px] px-3.5 text-sm font-semibold";

  return (
    <div className="mt-3.5 flex flex-wrap gap-2">
      {[{ id: "all", name: "everything" }, ...shown].map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onSelect(f.id)}
          aria-pressed={selected === f.id}
          className={`${chip} ${selected === f.id ? "border-ink bg-pink" : "border-line bg-paper text-muted"}`}
        >
          {f.name}
        </button>
      ))}
      <Link href="/box" className={`${chip} border-dashed border-ink`}>
        {folders.length === 0 ? "+ start a recipe box" : "recipe box →"}
      </Link>
    </div>
  );
}

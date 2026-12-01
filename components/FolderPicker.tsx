"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Thumb } from "@/components/IdeaRow";
import { errorText, fileInFolder } from "@/lib/data";
import { matchesQuery, splitQuery } from "@/lib/ingredients";
import type { Folder, Idea } from "@/lib/types";

/** Sheet for filing recipes you already have into a folder: tick what belongs, untick what doesn't. */
export function FolderPicker({
  folder,
  folders,
  ideas,
  urls,
  onClose,
  onSaved,
}: {
  folder: Folder;
  folders: Folder[];
  ideas: Idea[];
  urls: Record<string, string>;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [ticked, setTicked] = useState(() => new Set(ideas.filter((i) => i.folder_ids.includes(folder.id)).map((i) => i.id)));
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // what's already in here goes first; the order stays put while you tick
  const [order] = useState(() => {
    const inside = ideas.filter((i) => i.folder_ids.includes(folder.id));
    return [...inside, ...ideas.filter((i) => !i.folder_ids.includes(folder.id))];
  });

  const terms = useMemo(() => splitQuery(query), [query]);
  const shown = order.filter(
    (idea) => terms.length === 0 || terms.every((t) => matchesQuery(idea.name, t) || idea.ingredients.some((ing) => matchesQuery(ing, t))),
  );

  const folderName = (id: string) => folders.find((f) => f.id === id)?.name;

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function flip(id: string) {
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await fileInFolder(folder.id, ideas, ticked);
      await onSaved();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30" role="dialog" aria-modal="true" aria-label={`Add to ${folder.name}`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-ink/35" />
      <div className="absolute inset-x-0 bottom-0 top-[10dvh] mx-auto flex max-w-md flex-col rounded-t-3xl border-t-[1.3px] border-ink bg-bg px-[22px] pt-2.5">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="min-w-0 truncate text-[21px] font-bold">add to {folder.name}</h2>
          <button type="button" onClick={onClose} className="min-h-8 flex-none text-sm font-semibold underline">
            cancel
          </button>
        </div>
        <p className="mt-0.5 text-[13px] text-muted">tick everything that belongs here</p>

        {ideas.length > 6 && (
          <label className="mt-3 flex h-[42px] flex-none items-center gap-2.5 rounded-[13px] border-[1.3px] border-ink bg-paper px-3">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="find a recipe"
              aria-label="Find a recipe"
              className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:font-medium placeholder:text-muted/70"
            />
          </label>
        )}

        <div className="dashed-t mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {ideas.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <p className="text-base font-bold">no recipes yet</p>
              <Link href="/new" className="mt-1 rounded-2xl border-[1.3px] border-ink bg-pink px-5 py-3 text-[15px] font-bold">
                add a recipe
              </Link>
            </div>
          ) : shown.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">nothing called &ldquo;{query}&rdquo;</p>
          ) : (
            shown.map((idea) => {
              const on = ticked.has(idea.id);
              const elsewhere = idea.folder_ids
                .filter((f) => f !== folder.id)
                .map(folderName)
                .filter(Boolean)
                .join(", ");
              return (
                <button
                  key={idea.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => flip(idea.id)}
                  className="dashed-b flex w-full items-center gap-3 py-[9px] text-left"
                >
                  <Thumb idea={idea} url={idea.photo_path ? urls[idea.photo_path] : undefined} size={42} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{idea.name}</span>
                    {elsewhere && <span className="block truncate text-xs text-muted">{elsewhere}</span>}
                  </span>
                  <span
                    className={`flex h-6 w-6 flex-none items-center justify-center rounded-lg border-[1.3px] border-ink ${on ? "bg-sage" : "bg-paper"}`}
                    aria-hidden="true"
                  >
                    {on && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex-none pt-3" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
          {error && <p className="mb-2 text-sm font-semibold text-bad">{error}</p>}
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="h-[52px] w-full rounded-2xl border-[1.3px] border-ink bg-pink text-base font-bold disabled:opacity-60"
          >
            {busy
              ? "saving…"
              : `save · ${ticked.size} recipe${ticked.size === 1 ? "" : "s"} in ${folder.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { BottomNav } from "@/components/BottomNav";
import { tintFor } from "@/components/FoodIcon";
import { Thumb } from "@/components/IdeaRow";
import { createFolder, errorText } from "@/lib/data";
import { useKitchen } from "@/lib/useIdeas";

/** "my recipe box": every folder as a little card with a tab, plus a card to make a new one. */
export function BoxScreen() {
  const router = useRouter();
  const { ideas, urls, folders, loading, error, reload } = useKitchen();
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return folders
      .filter((f) => !q || f.name.includes(q))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((folder) => ({ folder, items: ideas.filter((i) => i.folder_ids.includes(folder.id)) }));
  }, [folders, ideas, query]);

  const filed = ideas.filter((i) => i.folder_ids.length > 0).length;

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return setAdding(false);
    setBusy(true);
    setFormError(null);
    try {
      const folder = await createFolder(draft);
      setDraft("");
      setAdding(false);
      void reload();
      // straight into picking what goes in it
      router.push(`/box/${folder.id}?add=1`);
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-[22px] pt-[26px]">
      <Link href="/" className="flex min-h-8 items-center text-[13px] font-semibold text-muted">
        ‹ ideas
      </Link>
      <h1 className="mt-1 text-[30px] font-bold leading-[1.05]">my recipe box</h1>
      <p className="mt-1.5 text-[13px] text-muted">
        {folders.length} folder{folders.length === 1 ? "" : "s"} · {filed} recipe{filed === 1 ? "" : "s"} filed
      </p>

      {folders.length > 8 && (
        <label className="mt-4 flex h-11 items-center gap-2.5 rounded-[14px] border-[1.3px] border-ink bg-paper px-3.5">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="find a folder"
            aria-label="Find a folder"
            className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:font-medium placeholder:text-muted/70"
          />
        </label>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">opening the box…</p>
      ) : error ? (
        <p className="py-10 text-sm font-semibold text-bad">{error}</p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5">
          {cards.map(({ folder, items }) => (
            <Link key={folder.id} href={`/box/${folder.id}`} className="relative block pt-[22px]">
              <span
                className="absolute left-3 top-0 z-[1] h-6 max-w-[80%] truncate rounded-t-[10px] border-[1.3px] border-b-0 border-ink px-3 text-[13px] font-bold leading-[22px]"
                style={{ background: tintFor(folder.id) }}
              >
                {folder.name}
              </span>
              <span className="flex min-h-[108px] flex-col justify-between gap-3 rounded-[14px] border-[1.3px] border-ink bg-paper p-3">
                <span className="text-[13px] font-semibold text-muted">
                  {items.length} recipe{items.length === 1 ? "" : "s"}
                </span>
                {items.length === 0 ? (
                  <span className="text-xs text-muted">empty for now</span>
                ) : (
                  <span className="flex">
                    {items.slice(0, 3).map((idea, i) => (
                      <span key={idea.id} className={i > 0 ? "-ml-2.5" : ""}>
                        <Thumb idea={idea} url={idea.photo_path ? urls[idea.photo_path] : undefined} size={36} />
                      </span>
                    ))}
                    {items.length > 3 && <span className="ml-1.5 self-center text-xs font-semibold text-muted">+{items.length - 3}</span>}
                  </span>
                )}
              </span>
            </Link>
          ))}

          {!query && (
            <div className="pt-[22px]">
              {adding ? (
                <form
                  onSubmit={add}
                  className="flex min-h-[108px] flex-col justify-between gap-2 rounded-[14px] border-[1.3px] border-dashed border-ink p-3"
                >
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="folder name"
                    maxLength={40}
                    enterKeyHint="done"
                    aria-label="New folder name"
                    className="h-9 border-b-[1.3px] border-ink bg-transparent text-base font-semibold outline-none placeholder:text-muted"
                  />
                  <span className="flex gap-3 text-[13px] font-semibold">
                    <button type="submit" disabled={busy} className="min-h-8 underline">
                      add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdding(false);
                        setFormError(null);
                      }}
                      className="min-h-8 text-muted underline"
                    >
                      cancel
                    </button>
                  </span>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAdding(true);
                    setDraft("");
                  }}
                  className="flex min-h-[108px] w-full items-center justify-center rounded-[14px] border-[1.3px] border-dashed border-ink text-sm font-bold"
                >
                  + new folder
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {formError && <p className="mt-3 text-sm font-semibold text-bad">{formError}</p>}
      {query && cards.length === 0 && <p className="mt-6 text-center text-sm text-muted">no folder called &ldquo;{query}&rdquo;</p>}

      <BottomNav />
    </main>
  );
}

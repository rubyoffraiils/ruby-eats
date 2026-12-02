"use client";

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { IdeaRow } from "@/components/IdeaRow";
import { errorText, savePantry } from "@/lib/data";
import { ALWAYS_HAVE, cleanTag, missingFrom, normalize } from "@/lib/ingredients";
import { SHELVES, shelfOf, tidyShelves, type ShelfKey, type ShelfMap } from "@/lib/shelves";
import { useKitchen } from "@/lib/useIdeas";

export function PantryScreen() {
  const { ideas, urls, pantry, shelves, setPantry, loading, error } = useKitchen();
  // the shelf you've opened up big (one at a time)
  const [big, setBig] = useState<ShelfKey | null>(null);
  const [typeNow, setTypeNow] = useState(false);
  const [draft, setDraft] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const saving = useRef(Promise.resolve());

  function update(items: string[], map: ShelfMap) {
    const tidy = tidyShelves(items, map);
    setPantry(items, tidy);
    setSaveError(null);
    // one save at a time, in order
    saving.current = saving.current.then(() => savePantry(items, tidy)).catch((err) => setSaveError(errorText(err)));
  }

  /** Puts what you typed on this shelf. Typing something you already have moves it here. */
  function addTo(shelf: ShelfKey, raw: string) {
    const items = [...pantry];
    const map: ShelfMap = { ...shelves };
    for (const part of raw.split(/[,\n]/)) {
      const tag = cleanTag(part);
      if (!tag) continue;
      const already = items.find((i) => normalize(i) === normalize(tag));
      if (!already) items.push(tag);
      map[already ?? tag] = shelf;
    }
    update(items, map);
  }

  function takeOut(item: string) {
    const map = { ...shelves };
    delete map[item];
    update(
      pantry.filter((p) => p !== item),
      map,
    );
  }

  function submit(e: FormEvent, shelf: ShelfKey) {
    e.preventDefault();
    if (draft.trim()) addTo(shelf, draft);
    setDraft("");
  }

  function open(shelf: ShelfKey | null, thenType = false) {
    if (big && draft.trim()) addTo(big, draft);
    setDraft("");
    setBig(shelf);
    setTypeNow(thenType);
  }

  const onShelf = useMemo(() => {
    const out = Object.fromEntries(SHELVES.map((s) => [s.key, [] as string[]])) as Record<ShelfKey, string[]>;
    for (const item of pantry) out[shelfOf(item, shelves)].push(item);
    return out;
  }, [pantry, shelves]);

  const { ready, almost } = useMemo(() => {
    const scored = ideas
      .filter((i) => i.ingredients.length > 0)
      .map((idea) => ({ idea, missing: missingFrom(idea.ingredients, pantry) }));
    return {
      ready: scored.filter((s) => s.missing.length === 0),
      almost: scored.filter((s) => s.missing.length === 1),
    };
  }, [ideas, pantry]);

  return (
    <main className="mx-auto max-w-md px-[22px] pt-[26px]">
      <div className="flex items-baseline justify-between">
        <h1 className="text-[30px] font-bold leading-[1.05]">my pantry</h1>
        {!loading && (
          <span className="text-[13px] text-muted">
            {pantry.length} thing{pantry.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
      <p className="mt-2 text-[13px] text-muted">tap something to take it out when you run out.</p>

      {/* the cupboard */}
      <div className="mt-4 overflow-hidden rounded-[18px] border-[1.3px] border-ink bg-paper">
        {SHELVES.map((shelf) => {
          const items = onShelf[shelf.key];
          const isBig = big === shelf.key;
          return (
            <div key={shelf.key} className={isBig ? "bg-bg" : ""}>
              <button
                type="button"
                onClick={() => open(isBig ? null : shelf.key)}
                aria-expanded={isBig}
                className={`flex w-full items-center gap-2 px-3 text-left font-bold ${isBig ? "min-h-11 pt-2 text-[15px]" : "min-h-9 pt-1.5 text-xs text-muted"}`}
              >
                <span className="flex-1 tracking-[.3px]">{shelf.name}</span>
                <span className="flex-none text-xs font-semibold text-muted">{isBig ? "done" : items.length || ""}</span>
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  aria-hidden="true"
                  className={`flex-none transition-transform ${isBig ? "-rotate-90" : "rotate-90"}`}
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>

              {isBig ? (
                <>
                  <form onSubmit={(e) => submit(e, shelf.key)} className="mx-3 mb-3 mt-1 flex h-11 items-center gap-2 rounded-[13px] border-[1.3px] border-ink bg-paper pl-3 pr-1.5">
                    <input
                      autoFocus={typeNow}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`add to ${shelf.name}…`}
                      aria-label={`Add to ${shelf.name}`}
                      enterKeyHint="done"
                      className="min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:font-medium placeholder:text-muted/70"
                    />
                    <button
                      type="submit"
                      className="h-8 flex-none rounded-[10px] border-[1.3px] border-ink px-3 text-sm font-bold"
                      style={{ background: shelf.tint }}
                    >
                      add
                    </button>
                  </form>
                  {items.length === 0 ? (
                    <p className="px-3 pb-3 text-[13px] text-muted">nothing on this shelf yet.</p>
                  ) : (
                    // every row of jars sits on its own plank
                    <div
                      className="flex flex-wrap gap-x-1.5 gap-y-[9px] px-3 pb-[9px]"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, transparent 0 36px, var(--ink) 36px 37.3px, #e8d9c0 37.3px 43.7px, var(--ink) 43.7px 45px)",
                      }}
                    >
                      {items.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => takeOut(item)}
                          aria-label={`Take out ${item}`}
                          className="flex h-9 flex-none items-center whitespace-nowrap rounded-[12px_12px_3px_3px] border-[1.3px] border-b-0 border-ink px-3.5 text-[15px] font-semibold"
                          style={{ background: shelf.tint }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                  {items.length === 0 && <div className="h-[7px] border-y-[1.3px] border-ink bg-[#e8d9c0]" />}
                </>
              ) : (
                <>
                  <div className="flex items-end gap-[5px] overflow-x-auto px-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {items.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => takeOut(item)}
                        aria-label={`Take out ${item}`}
                        className="flex h-[30px] flex-none items-center whitespace-nowrap rounded-[11px_11px_3px_3px] border-[1.3px] border-b-0 border-ink px-[11px] text-[13px] font-semibold"
                        style={{ background: shelf.tint }}
                      >
                        {item}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => open(shelf.key, true)}
                      aria-label={`Add to ${shelf.name}`}
                      className="flex h-[30px] min-w-[34px] flex-none items-center justify-center rounded-[11px_11px_3px_3px] border-[1.3px] border-b-0 border-dashed border-ink px-2.5 text-[15px] font-semibold text-muted"
                    >
                      +
                    </button>
                  </div>
                  {/* the plank */}
                  <div className="h-[7px] border-y-[1.3px] border-ink bg-[#e8d9c0]" />
                </>
              )}
            </div>
          );
        })}
        <div className="h-2" />
      </div>

      <p className="mt-3.5 text-[13px] text-muted">always assumed: {ALWAYS_HAVE.join(", ")}</p>
      {saveError && <p className="mt-2 text-sm font-semibold text-bad">couldn&apos;t save: {saveError}</p>}

      {loading ? (
        <p className="py-8 text-center text-sm text-muted">checking the cupboards…</p>
      ) : error ? (
        <p className="py-8 text-sm font-semibold text-bad">{error}</p>
      ) : (
        <>
          <Section title="you can make now" mark="var(--sage)" count={ready.length}>
            {ready.length === 0 ? (
              <p className="dashed-b py-4 text-sm text-muted">nothing fully covered yet. stock the shelves above.</p>
            ) : (
              ready.map(({ idea }) => (
                <IdeaRow key={idea.id} idea={idea} url={idea.photo_path ? urls[idea.photo_path] : undefined} />
              ))
            )}
          </Section>
          <Section title="missing one thing" mark="var(--pink)" count={almost.length}>
            {almost.length === 0 ? (
              <p className="dashed-b py-4 text-sm text-muted">nothing one ingredient away right now.</p>
            ) : (
              almost.map(({ idea, missing }) => (
                <IdeaRow
                  key={idea.id}
                  idea={idea}
                  url={idea.photo_path ? urls[idea.photo_path] : undefined}
                  sub={
                    <>
                      need <b className="text-ink">{missing[0]}</b>
                    </>
                  }
                />
              ))
            )}
          </Section>
        </>
      )}

      <BottomNav active="pantry" />
    </main>
  );
}

function Section({ title, mark, count, children }: { title: string; mark: string; count: number; children: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="dashed-b flex items-baseline justify-between pb-1 text-[15px] font-bold">
        <span style={{ boxShadow: `inset 0 -7px 0 ${mark}` }}>{title}</span>
        <span className="text-[13px] font-medium text-muted">{count}</span>
      </div>
      {children}
    </section>
  );
}

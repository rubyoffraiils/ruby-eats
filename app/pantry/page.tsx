"use client";

import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { IdeaRow } from "@/components/IdeaRow";
import { errorText, savePantry } from "@/lib/data";
import { ALWAYS_HAVE, addTags, missingFrom } from "@/lib/ingredients";
import { useKitchen } from "@/lib/useIdeas";

export default function PantryPage() {
  const { ideas, urls, pantry, setPantry, loading, error } = useKitchen();
  const [draft, setDraft] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const saving = useRef(Promise.resolve());

  function update(next: string[]) {
    setPantry(next);
    setSaveError(null);
    // one save at a time, in order
    saving.current = saving.current.then(() => savePantry(next)).catch((err) => setSaveError(errorText(err)));
  }

  function add(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    update(addTags(pantry, draft));
    setDraft("");
  }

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
      <h1 className="text-[30px] font-bold leading-[1.05]">my pantry</h1>
      <p className="mt-2 text-[13px] text-muted">tap something to take it out when you run out.</p>

      <div className="mt-4 flex flex-wrap gap-[7px]">
        {pantry.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => update(pantry.filter((p) => p !== item))}
            aria-label={`Remove ${item}`}
            className="flex h-[34px] items-center gap-1.5 rounded-full border-[1.3px] border-ink bg-paper pl-3 pr-2 text-sm font-semibold"
          >
            {item}
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        ))}
        <form onSubmit={add} className="flex h-[34px] items-center gap-1 rounded-full border-[1.3px] border-dashed border-ink pl-3 pr-1 text-sm font-semibold">
          +
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="add"
            aria-label="Add to pantry"
            enterKeyHint="done"
            className="w-24 bg-transparent text-base outline-none placeholder:text-muted"
          />
        </form>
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
              <p className="dashed-b py-4 text-sm text-muted">nothing fully covered yet. add what you&apos;ve got above.</p>
            ) : (
              ready.map(({ idea }) => (
                <IdeaRow
                  key={idea.id}
                  idea={idea}
                  url={idea.photo_path ? urls[idea.photo_path] : undefined}
                  sub={idea.status === "made" ? `made ${idea.times_made}×` : "want to try"}
                />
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

"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FoodIcon, tintFor } from "@/components/FoodIcon";
import { statusLabel } from "@/components/IdeaRow";
import { deleteIdea, errorText, getIdea, getPantry, listFolders, markMadeAgain, photoUrls } from "@/lib/data";
import { inPantry } from "@/lib/ingredients";
import type { Folder, Idea } from "@/lib/types";

export function IdeaDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [idea, setIdea] = useState<Idea | null | undefined>(undefined);
  const [photo, setPhoto] = useState<string | undefined>();
  const [pantry, setPantry] = useState<string[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [found, kitchen, folderList] = await Promise.all([getIdea(id), getPantry(), listFolders()]);
        const urls = found?.photo_path ? await photoUrls([found.photo_path]) : {};
        if (cancelled) return;
        setIdea(found);
        setPantry(kitchen.items);
        setFolders(folderList);
        setPhoto(found?.photo_path ? urls[found.photo_path] : undefined);
      } catch (err) {
        if (!cancelled) setError(errorText(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const have = useMemo(() => (idea ? idea.ingredients.filter((i) => inPantry(i, pantry)) : []), [idea, pantry]);

  async function madeAgain() {
    if (!idea) return;
    setBusy(true);
    try {
      setIdea(await markMadeAgain(idea));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!idea) return;
    setBusy(true);
    try {
      await deleteIdea(idea);
      router.push("/");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  if (error) return <Shell><p className="text-sm font-semibold text-bad">{error}</p></Shell>;
  if (idea === undefined) return <Shell><p className="py-10 text-center text-sm text-muted">finding that card…</p></Shell>;
  if (idea === null)
    return (
      <Shell>
        <p className="py-10 text-center text-sm text-muted">this card isn&apos;t in your box anymore.</p>
      </Shell>
    );

  return (
    <Shell editHref={`/idea/${idea.id}/edit`}>
      <article className="flex flex-col gap-3 rounded-[22px] border-[1.3px] border-ink bg-pink px-3 pb-3.5 pt-3">
        <div className="flex justify-between px-1 text-sm font-semibold">
          <span>{idea.status === "made" ? "made it" : "want to try"}</span>
          {idea.status === "made" && <span>{statusLabel(idea)}</span>}
        </div>
        <div
          className="flex h-[230px] items-center justify-center overflow-hidden rounded-[14px] border-[1.3px] border-ink"
          style={{ background: photo ? "var(--paper)" : tintFor(idea.id) }}
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed Supabase links change hourly
            <img src={photo} alt={idea.name} className="h-full w-full object-cover" />
          ) : (
            <FoodIcon name={idea.icon} size={120} />
          )}
        </div>
        <h1 className="mx-1 text-[26px] font-bold leading-[1.1]">{idea.name}</h1>
        {idea.folder_ids.length > 0 && (
          <div className="mx-1 -mt-1 flex flex-wrap gap-1.5">
            {folders
              .filter((f) => idea.folder_ids.includes(f.id))
              .map((f) => (
                <span key={f.id} className="rounded-full border-[1.3px] border-ink bg-paper px-2.5 py-0.5 text-xs font-semibold">
                  {f.name}
                </span>
              ))}
          </div>
        )}
        <div className="flex flex-col gap-2 rounded-[14px] border-[1.3px] border-ink bg-paper px-3.5 py-3">
          <span className="text-[13px] font-bold">ingredients</span>
          {idea.ingredients.length === 0 ? (
            <p className="text-sm text-muted">none added yet.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-2 gap-y-1.5">
              {idea.ingredients.map((ing) => {
                const got = have.includes(ing);
                return (
                  <li key={ing} className={`flex items-center gap-[7px] text-sm font-medium ${got ? "" : "text-muted"}`}>
                    <span
                      className={`flex h-[15px] w-[15px] flex-none items-center justify-center rounded border-[1.3px] ${got ? "border-ink bg-sage" : "border-dashed border-muted"}`}
                      aria-label={got ? "in your pantry" : "not in your pantry"}
                    >
                      {got && (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      )}
                    </span>
                    {ing}
                  </li>
                );
              })}
            </ul>
          )}
          {idea.note && <p className="dashed-t pt-2 text-sm leading-relaxed">{idea.note}</p>}
        </div>
      </article>

      {(idea.recipe || idea.source_url) && (
        <section className="mt-5 rounded-[14px] border-[1.3px] border-ink bg-paper px-4 py-3.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px] font-bold">recipe</h2>
            {idea.source_url && /^https?:\/\//.test(idea.source_url) && (
              <a href={idea.source_url} target="_blank" rel="noreferrer" className="text-[13px] font-semibold underline">
                source link
              </a>
            )}
          </div>
          {idea.recipe && <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{idea.recipe}</p>}
        </section>
      )}

      <button
        type="button"
        onClick={madeAgain}
        disabled={busy}
        className="mt-4 h-[52px] w-full rounded-2xl border-[1.3px] border-ink bg-sage text-[15px] font-bold disabled:opacity-60"
      >
        {idea.status === "made" ? "made it again" : "i made it!"}
      </button>

      <div className="mt-6 flex justify-center pb-10">
        {confirmDelete ? (
          <div className="flex items-center gap-3 text-sm font-semibold">
            <span>delete this card for good?</span>
            <button type="button" onClick={remove} disabled={busy} className="min-h-10 text-bad underline">
              yes, delete
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="min-h-10 underline">
              keep it
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-10 text-sm font-semibold text-muted underline">
            delete card
          </button>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children, editHref }: { children: ReactNode; editHref?: string }) {
  return (
    <main className="mx-auto max-w-md px-[22px] pt-5">
      <div className="mb-3.5 flex items-center justify-between">
        <Link href="/" aria-label="Back to ideas" className="flex h-11 w-11 items-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        {editHref && (
          <Link href={editHref} className="flex min-h-11 items-center px-1 text-sm font-semibold underline">
            edit
          </Link>
        )}
      </div>
      {children}
    </main>
  );
}

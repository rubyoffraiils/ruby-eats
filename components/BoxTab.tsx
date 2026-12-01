"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BottomNav } from "@/components/BottomNav";
import { FolderPicker } from "@/components/FolderPicker";
import { tintFor } from "@/components/FoodIcon";
import { IdeaRow } from "@/components/IdeaRow";
import { deleteFolder, errorText, renameFolder } from "@/lib/data";
import { useKitchen } from "@/lib/useIdeas";

/** One folder in the recipe box: its recipes, plus rename and delete. */
export function BoxTab() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const { ideas, urls, folders, loading, error, reload } = useKitchen();
  const [mode, setMode] = useState<"idle" | "rename" | "delete">("idle");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  // a brand-new folder opens straight into "add recipes"
  const [picking, setPicking] = useState(() => params.get("add") === "1");

  function closePicker() {
    setPicking(false);
    if (params.get("add")) router.replace(`/box/${id}`);
  }

  const folder = folders.find((f) => f.id === id);
  const items = ideas.filter((i) => i.folder_ids.includes(id));

  function idle() {
    setMode("idle");
    setActionError(null);
  }

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (!folder || !draft.trim()) return idle();
    setBusy(true);
    setActionError(null);
    try {
      await renameFolder(folder.id, draft);
      await reload();
      setMode("idle");
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!folder) return;
    setBusy(true);
    try {
      await deleteFolder(folder.id, ideas);
      setMode("idle");
      router.push("/box");
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-[22px] pt-[26px]">
      <Link href="/box" className="flex min-h-8 items-center text-[13px] font-semibold text-muted">
        ‹ recipe box
      </Link>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted">opening the box…</p>
      ) : error ? (
        <p className="py-10 text-sm font-semibold text-bad">{error}</p>
      ) : !folder ? (
        <p className="py-10 text-center text-sm text-muted">this folder isn&apos;t in your recipe box anymore.</p>
      ) : (
        <>
          <div className="mt-3">
            <span
              className="inline-block max-w-full truncate rounded-t-[12px] border-[1.3px] border-b-0 border-ink px-4 pt-1 text-[26px] font-bold leading-[1.3]"
              style={{ background: tintFor(folder.id) }}
            >
              {folder.name}
            </span>
            <div className="border-t-[1.3px] border-ink" />
          </div>

          <div className="mt-2 flex min-h-9 flex-wrap items-center gap-3 text-[13px] font-semibold">
            {mode === "rename" ? (
              <form onSubmit={rename} className="flex items-center gap-2">
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={40}
                  aria-label="Folder name"
                  className="h-8 w-40 border-b-[1.3px] border-ink bg-transparent text-base outline-none"
                />
                <button type="submit" disabled={busy} className="min-h-8 underline">
                  save
                </button>
                <button type="button" onClick={idle} className="min-h-8 text-muted underline">
                  cancel
                </button>
              </form>
            ) : mode === "delete" ? (
              <>
                <span>delete the &ldquo;{folder.name}&rdquo; folder? recipes stay.</span>
                <button type="button" onClick={remove} disabled={busy} className="min-h-8 text-bad underline">
                  delete
                </button>
                <button type="button" onClick={idle} className="min-h-8 underline">
                  keep
                </button>
              </>
            ) : (
              <>
                <span className="text-muted">
                  {items.length} recipe{items.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPicking(true);
                    setActionError(null);
                  }}
                  className="min-h-8 underline"
                >
                  + add recipes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(folder.name);
                    setMode("rename");
                    setActionError(null);
                  }}
                  className="min-h-8 text-muted underline"
                >
                  rename
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("delete");
                    setActionError(null);
                  }}
                  className="min-h-8 text-muted underline"
                >
                  delete folder
                </button>
              </>
            )}
          </div>
          {actionError && <p className="mt-1 text-sm font-semibold text-bad">{actionError}</p>}

          <div className="dashed-t mt-3">
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <p className="text-base font-bold">nothing filed under {folder.name} yet</p>
                <p className="text-sm text-muted">pick from the recipes you already have.</p>
                <button
                  type="button"
                  onClick={() => setPicking(true)}
                  className="mt-2 rounded-2xl border-[1.3px] border-ink bg-pink px-5 py-3 text-[15px] font-bold"
                >
                  add recipes
                </button>
              </div>
            ) : (
              items.map((idea) => (
                <IdeaRow key={idea.id} idea={idea} url={idea.photo_path ? urls[idea.photo_path] : undefined} />
              ))
            )}
          </div>
        </>
      )}

      {picking && folder && (
        <FolderPicker folder={folder} folders={folders} ideas={ideas} urls={urls} onClose={closePicker} onSaved={reload} />
      )}

      <BottomNav />
    </main>
  );
}

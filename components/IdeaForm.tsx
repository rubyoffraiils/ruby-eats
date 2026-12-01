"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FoodIcon, ICON_KEYS, type IconKey } from "@/components/FoodIcon";
import { createFolder, errorText, listFolders, saveIdea } from "@/lib/data";
import { addTags, normalize, pullIngredients } from "@/lib/ingredients";
import type { Folder, Idea, Status } from "@/lib/types";

export function IdeaForm({ initial, initialPhotoUrl }: { initial?: Idea; initialPhotoUrl?: string }) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState<IconKey>(initial?.icon ?? "onigiri");
  const [status, setStatus] = useState<Status>(initial?.status ?? "made");
  const [ingredients, setIngredients] = useState<string[]>(initial?.ingredients ?? []);
  const [draft, setDraft] = useState("");
  const [recipe, setRecipe] = useState(initial?.recipe ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [sourceUrl, setSourceUrl] = useState(initial?.source_url ?? "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | undefined>(initialPhotoUrl);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [pulled, setPulled] = useState<string[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [folderIds, setFolderIds] = useState<string[]>(initial?.folder_ids ?? []);
  const [newFolder, setNewFolder] = useState<string | null>(null);
  const [allTabs, setAllTabs] = useState(false);
  const [tabQuery, setTabQuery] = useState("");
  const [busy, setBusy] = useState<string | false>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Load folders every time the form is shown (they can change on the home screen).
  useEffect(() => {
    let cancelled = false;
    listFolders()
      .then((list) => {
        if (!cancelled) setFolders(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleFolder(id: string) {
    setFolderIds((ids) => (ids.includes(id) ? ids.filter((f) => f !== id) : [...ids, id]));
  }

  async function addFolder(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    const name = newFolder?.trim();
    if (!name) return setNewFolder(null);
    try {
      const folder = await createFolder(name);
      setFolders((list) => [...list, folder]);
      setFolderIds((ids) => [...ids, folder.id]);
      setNewFolder(null);
    } catch (err) {
      setError(errorText(err));
    }
  }

  // Tabs you've ticked come first; the rest stay tucked behind "+ more" until asked for.
  const sortedTabs = [...folders].sort(
    (a, b) => Number(folderIds.includes(b.id)) - Number(folderIds.includes(a.id)) || a.name.localeCompare(b.name),
  );
  const visibleTabs = allTabs
    ? sortedTabs.filter((f) => !tabQuery.trim() || f.name.includes(tabQuery.trim().toLowerCase()))
    : sortedTabs.slice(0, Math.max(6, folderIds.length));
  const hiddenTabs = folders.length - (allTabs ? folders.length : visibleTabs.length);

  // Free the local preview link when it's replaced.
  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  /** Back to a blank card (or the saved values when editing). Screens stay alive between visits, so this matters. */
  function reset() {
    setName(initial?.name ?? "");
    setIcon(initial?.icon ?? "onigiri");
    setStatus(initial?.status ?? "made");
    setIngredients(initial?.ingredients ?? []);
    setDraft("");
    setRecipe(initial?.recipe ?? "");
    setNote(initial?.note ?? "");
    setSourceUrl(initial?.source_url ?? "");
    setPhoto(null);
    setPreview(initialPhotoUrl);
    setRemovePhoto(false);
    setPulled([]);
    setFolderIds(initial?.folder_ids ?? []);
    setNewFolder(null);
    setAllTabs(false);
    setTabQuery("");
    setBusy(false);
    setError(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    setPhoto(file);
    setRemovePhoto(false);
    setPreview(URL.createObjectURL(file));
  }

  function clearPhoto() {
    setPhoto(null);
    setPreview(undefined);
    setRemovePhoto(true);
    if (fileInput.current) fileInput.current.value = "";
  }

  function commitDraft() {
    if (!draft.trim()) return;
    setIngredients((list) => addTags(list, draft));
    setDraft("");
  }

  function onDraftKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitDraft();
    } else if (e.key === "Backspace" && !draft && ingredients.length) {
      setIngredients((list) => list.slice(0, -1));
    }
  }

  /** When a recipe is pasted or typed, pull out any ingredients we don't have yet. */
  function pullFromRecipe() {
    const found = pullIngredients(recipe).filter((f) => !ingredients.some((i) => normalize(i) === normalize(f)));
    if (found.length === 0) return;
    setIngredients((list) => [...list, ...found]);
    setPulled(found);
  }

  function undoPull() {
    setIngredients((list) => list.filter((i) => !pulled.includes(i)));
    setPulled([]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("give it a name first");
      return;
    }
    setBusy("saving…");
    setError(null);
    try {
      const finalIngredients = draft.trim() ? addTags(ingredients, draft) : ingredients;
      const id = await saveIdea(
        { name, icon, status, ingredients: finalIngredients, note, recipe, source_url: sourceUrl, folder_ids: folderIds },
        { id: initial?.id, photo, removePhoto, oldPhotoPath: initial?.photo_path ?? null, onStep: setBusy },
      );
      reset();
      router.push(`/idea/${id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-[22px] pt-5 pb-10">
      <form onSubmit={submit} className="flex flex-col gap-[18px]">
        <div className="flex h-11 items-center justify-between">
          <Link
            href={initial ? `/idea/${initial.id}` : "/"}
            onClick={reset}
            className="flex min-h-11 items-center text-[15px] font-semibold"
          >
            cancel
          </Link>
          <span className="text-[19px] font-bold">{initial ? "edit idea" : "new idea"}</span>
          <span className="w-[50px]" />
        </div>

        <div className="flex gap-4">
          <div className="flex flex-none flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex h-24 w-24 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-[1.3px] border-dashed border-ink bg-paper text-[13px] font-semibold"
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- local preview
                <img src={preview} alt="your photo" className="h-full w-full object-cover" />
              ) : (
                <>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                  add photo
                </>
              )}
            </button>
            {preview && (
              <button type="button" onClick={clearPhoto} className="min-h-8 text-xs font-semibold text-muted underline">
                remove photo
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => choosePhoto(e.target.files?.[0])}
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">{preview ? "icon (shown if no photo)" : "or pick an icon"}</span>
            <div className="grid grid-cols-4 gap-[7px]">
              {ICON_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  aria-label={key}
                  aria-pressed={icon === key}
                  className={`flex aspect-square items-center justify-center rounded-xl border-ink ${icon === key ? "border-2 bg-blue" : "border-[1.3px] bg-paper"}`}
                >
                  <FoodIcon name={key} size={26} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="flex flex-col gap-0.5">
          <span className="text-[13px] font-bold">name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="spicy tuna onigiri"
            maxLength={120}
            className="h-[38px] border-b-[1.3px] border-ink bg-transparent text-[19px] font-bold outline-none placeholder:font-medium placeholder:text-muted/60"
          />
        </label>

        <div className="flex gap-2.5" role="group" aria-label="status">
          {(["made", "try"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className={`h-11 flex-1 rounded-xl border-[1.3px] text-sm font-bold ${status === s ? "border-ink bg-sage" : "border-line text-muted"}`}
            >
              {s === "made" ? "made it" : "want to try"}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <span className="flex items-baseline justify-between text-[13px] font-bold">
            file under <span className="text-xs font-medium text-muted">optional · pick any folders</span>
          </span>
          {allTabs && folders.length > 10 && (
            <input
              value={tabQuery}
              onChange={(e) => setTabQuery(e.target.value)}
              placeholder="find a folder"
              aria-label="Find a folder"
              className="h-9 border-b-[1.3px] border-ink bg-transparent text-base outline-none placeholder:text-sm placeholder:text-muted"
            />
          )}
          <div className="flex flex-wrap gap-1.5">
            {visibleTabs.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => toggleFolder(f.id)}
                aria-pressed={folderIds.includes(f.id)}
                className={`flex h-[30px] items-center rounded-full border-[1.3px] px-3 text-[13px] font-semibold ${
                  folderIds.includes(f.id) ? "border-ink bg-pink" : "border-line bg-paper text-muted"
                }`}
              >
                {f.name}
              </button>
            ))}
            {newFolder !== null ? (
              <input
                autoFocus
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addFolder(e);
                  if (e.key === "Escape") setNewFolder(null);
                }}
                onBlur={() => !newFolder.trim() && setNewFolder(null)}
                placeholder="folder name"
                maxLength={40}
                enterKeyHint="done"
                aria-label="New folder name"
                className="h-[30px] w-32 rounded-full border-[1.3px] border-dashed border-ink bg-transparent px-2.5 text-base font-semibold outline-none placeholder:text-[13px] placeholder:text-muted"
              />
            ) : (
              <>
                {hiddenTabs > 0 && (
                  <button
                    type="button"
                    onClick={() => setAllTabs(true)}
                    className="flex h-[30px] items-center rounded-full border-[1.3px] border-ink bg-paper px-3 text-[13px] font-semibold"
                  >
                    +{hiddenTabs} more
                  </button>
                )}
                {allTabs && folders.length > 6 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAllTabs(false);
                      setTabQuery("");
                    }}
                    className="flex h-[30px] items-center px-2 text-[13px] font-semibold text-muted underline"
                  >
                    show less
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNewFolder("")}
                  className="flex h-[30px] items-center rounded-full border-[1.3px] border-dashed border-ink px-3 text-[13px] font-semibold"
                >
                  + new folder
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between text-[13px] font-bold">
            <span>ingredients</span>
            {pulled.length > 0 && (
              <span className="text-xs font-medium text-muted">
                pulled {pulled.length} from your recipe ·{" "}
                <button type="button" onClick={undoPull} className="underline">
                  undo
                </button>
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ingredients.map((ing) => (
              <button
                key={ing}
                type="button"
                onClick={() => setIngredients((list) => list.filter((i) => i !== ing))}
                aria-label={`Remove ${ing}`}
                className="flex h-[30px] items-center gap-[5px] rounded-full border-[1.3px] border-ink bg-paper pl-[11px] pr-2 text-[13px] font-semibold"
              >
                {ing}
                <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="3.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            ))}
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onDraftKey}
              placeholder="+ add"
              aria-label="Add an ingredient"
              enterKeyHint="enter"
              className="h-[30px] w-28 rounded-full border-[1.3px] border-dashed border-ink bg-transparent px-2.5 text-base font-semibold outline-none placeholder:text-[13px] placeholder:text-muted"
            />
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-[13px] font-bold">
            recipe <span className="text-xs font-medium text-muted">optional · paste or type</span>
          </span>
          <textarea
            value={recipe}
            onChange={(e) => setRecipe(e.target.value)}
            onBlur={pullFromRecipe}
            rows={5}
            placeholder="paste a recipe here and i'll pull out the ingredients"
            className="resize-y rounded-[14px] border-[1.3px] border-ink bg-paper px-3 py-2 text-base leading-6 outline-none placeholder:text-sm placeholder:text-muted"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-[13px] font-bold">
            note <span className="text-xs font-medium text-muted">optional</span>
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="add pickles next time"
            className="h-[38px] border-b-[1.3px] border-ink bg-transparent text-base outline-none placeholder:text-muted/70"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-[13px] font-bold">
            link <span className="text-xs font-medium text-muted">optional · where it&apos;s from</span>
          </span>
          <input
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            type="url"
            inputMode="url"
            placeholder="https://"
            className="h-[38px] border-b-[1.3px] border-ink bg-transparent text-base outline-none placeholder:text-muted/70"
          />
        </label>

        {error && <p className="text-sm font-semibold text-bad">{error}</p>}

        <button
          type="submit"
          disabled={busy !== false}
          className="h-[52px] rounded-2xl border-[1.3px] border-ink bg-pink text-base font-bold disabled:opacity-60"
        >
          {busy || "save"}
        </button>
      </form>
    </main>
  );
}

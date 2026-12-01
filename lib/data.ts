import { supabase } from "@/lib/supabase";
import type { ShelfMap } from "@/lib/shelves";
import type { Folder, Idea, IdeaInput } from "@/lib/types";

const BUCKET = "photos";

/** Never let a step hang forever: give up with a clear message after `ms`. */
function withTimeout<T>(work: PromiseLike<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${what} took too long. Check your connection and try again.`)),
      ms,
    );
    Promise.resolve(work).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function userId(): Promise<string> {
  const { data } = await withTimeout(supabase().auth.getSession(), 10_000, "Checking your sign-in");
  const id = data.session?.user.id;
  if (!id) throw new Error("You're signed out. Sign in again to keep going.");
  return id;
}

function withDefaults(row: Record<string, unknown>): Idea {
  return { ...row, folder_ids: (row.folder_ids as string[] | null) ?? [] } as Idea;
}

export async function listIdeas(): Promise<Idea[]> {
  const { data, error } = await supabase()
    .from("ideas")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(withDefaults);
}

export async function getIdea(id: string): Promise<Idea | null> {
  const { data, error } = await supabase().from("ideas").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? withDefaults(data) : null;
}

/** Signed links for private photos, keyed by storage path. */
export async function photoUrls(paths: (string | null)[]): Promise<Record<string, string>> {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (wanted.length === 0) return {};
  const { data, error } = await supabase().storage.from(BUCKET).createSignedUrls(wanted, 60 * 60);
  if (error) return {};
  const out: Record<string, string> = {};
  for (const row of data ?? []) {
    if (row.path && row.signedUrl) out[row.path] = row.signedUrl;
  }
  return out;
}

/** Shrink a phone photo before upload so it's quick to load (max 1600px, JPEG). */
async function shrinkPhoto(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

async function uploadPhoto(file: File): Promise<string> {
  const uid = await userId();
  const blob = await withTimeout(shrinkPhoto(file), 15_000, "Preparing your photo");
  const path = `${uid}/${crypto.randomUUID()}.jpg`;
  const { error } = await withTimeout(
    supabase().storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false }),
    45_000,
    "Uploading your photo",
  );
  if (error) throw error;
  return path;
}

export async function saveIdea(
  input: IdeaInput,
  options: {
    id?: string;
    photo?: File | null;
    removePhoto?: boolean;
    oldPhotoPath?: string | null;
    onStep?: (step: string) => void;
  },
): Promise<string> {
  let photo_path: string | null | undefined = undefined;
  if (options.photo) {
    options.onStep?.("uploading photo…");
    photo_path = await uploadPhoto(options.photo);
  } else if (options.removePhoto) {
    photo_path = null;
  }
  options.onStep?.("saving…");

  const row = {
    name: input.name.trim(),
    icon: input.icon,
    status: input.status,
    ingredients: input.ingredients,
    note: input.note.trim() || null,
    recipe: input.recipe.trim() || null,
    source_url: input.source_url.trim() || null,
    folder_ids: input.folder_ids,
    ...(photo_path !== undefined ? { photo_path } : {}),
  };

  let id = options.id;
  if (id) {
    const { error } = await withTimeout(
      supabase().from("ideas").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id),
      20_000,
      "Saving",
    );
    if (error) throw error;
  } else {
    const { data, error } = await withTimeout(
      supabase()
        .from("ideas")
        .insert({ ...row, times_made: input.status === "made" ? 1 : 0 })
        .select("id")
        .single(),
      20_000,
      "Saving",
    );
    if (error) throw error;
    id = data.id as string;
  }

  // Tidy up the old photo once the new one is saved (best effort).
  if (photo_path !== undefined && options.oldPhotoPath && options.oldPhotoPath !== photo_path) {
    // don't block the save on cleanup
    void supabase().storage.from(BUCKET).remove([options.oldPhotoPath]);
  }
  return id;
}

export async function markMadeAgain(idea: Idea): Promise<Idea> {
  const { data, error } = await supabase()
    .from("ideas")
    .update({ status: "made", times_made: idea.times_made + 1, updated_at: new Date().toISOString() })
    .eq("id", idea.id)
    .select("*")
    .single();
  if (error) throw error;
  return withDefaults(data);
}

export async function deleteIdea(idea: Idea): Promise<void> {
  const { error } = await supabase().from("ideas").delete().eq("id", idea.id);
  if (error) throw error;
  if (idea.photo_path) await supabase().storage.from(BUCKET).remove([idea.photo_path]);
}

export type Pantry = { items: string[]; shelves: ShelfMap };

export async function getPantry(): Promise<Pantry> {
  // "*" so an older database without the shelves column still loads
  const { data, error } = await supabase().from("pantry").select("*").maybeSingle();
  if (error) throw error;
  return {
    items: (data?.items as string[] | undefined) ?? [],
    shelves: (data?.shelves as ShelfMap | null | undefined) ?? {},
  };
}

export async function savePantry(items: string[], shelves: ShelfMap): Promise<void> {
  const uid = await userId();
  const { error } = await withTimeout(
    supabase().from("pantry").upsert({ user_id: uid, items, shelves, updated_at: new Date().toISOString() }),
    20_000,
    "Saving your pantry",
  );
  if (error) {
    if (/shelves/.test(error.message)) {
      throw new Error("the pantry needs one more setup step: run supabase/shelves.sql in Supabase.");
    }
    throw error;
  }
}

// ── folders ──────────────────────────────────────────────────────────────────

export async function listFolders(): Promise<Folder[]> {
  const { data, error } = await supabase()
    .from("folders")
    .select("id, name, created_at")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Folder[];
}

function folderError(err: unknown, name: string): Error {
  if (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "23505") {
    return new Error(`you already have a folder called "${name}"`);
  }
  return err instanceof Error ? err : new Error(errorText(err));
}

export async function createFolder(name: string): Promise<Folder> {
  const clean = name.trim().toLowerCase().slice(0, 40);
  const { data, error } = await supabase().from("folders").insert({ name: clean }).select("id, name, created_at").single();
  if (error) throw folderError(error, clean);
  return data as Folder;
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const clean = name.trim().toLowerCase().slice(0, 40);
  const { error } = await supabase().from("folders").update({ name: clean }).eq("id", id);
  if (error) throw folderError(error, clean);
}

/** Deletes the folder only; the recipes in it stay. */
export async function deleteFolder(id: string, ideas: Idea[]): Promise<void> {
  for (const idea of ideas.filter((i) => i.folder_ids.includes(id))) {
    const { error } = await supabase()
      .from("ideas")
      .update({ folder_ids: idea.folder_ids.filter((f) => f !== id) })
      .eq("id", idea.id);
    if (error) throw error;
  }
  const { error } = await supabase().from("folders").delete().eq("id", id);
  if (error) throw error;
}

/** Makes the folder hold exactly the ticked recipes. Doesn't touch updated_at, so nothing jumps around on home. */
export async function fileInFolder(folderId: string, ideas: Idea[], ticked: Set<string>): Promise<void> {
  const changes = ideas.flatMap((idea) => {
    const inside = idea.folder_ids.includes(folderId);
    const want = ticked.has(idea.id);
    if (inside === want) return [];
    const folder_ids = want ? [...idea.folder_ids, folderId] : idea.folder_ids.filter((f) => f !== folderId);
    return [{ id: idea.id, folder_ids }];
  });
  const results = await withTimeout(
    Promise.all(changes.map((c) => supabase().from("ideas").update({ folder_ids: c.folder_ids }).eq("id", c.id))),
    20_000,
    "Saving the folder",
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}

export function errorText(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  return "Something went wrong. Try again?";
}

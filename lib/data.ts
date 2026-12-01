import { supabase } from "@/lib/supabase";
import type { Idea, IdeaInput } from "@/lib/types";

const BUCKET = "photos";

async function userId(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("You're signed out. Sign in again to keep going.");
  return id;
}

export async function listIdeas(): Promise<Idea[]> {
  const { data, error } = await supabase()
    .from("ideas")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Idea[];
}

export async function getIdea(id: string): Promise<Idea | null> {
  const { data, error } = await supabase().from("ideas").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Idea | null;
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
  const blob = await shrinkPhoto(file);
  const path = `${uid}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase()
    .storage.from(BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export async function saveIdea(
  input: IdeaInput,
  options: { id?: string; photo?: File | null; removePhoto?: boolean; oldPhotoPath?: string | null },
): Promise<string> {
  let photo_path: string | null | undefined = undefined;
  if (options.photo) photo_path = await uploadPhoto(options.photo);
  else if (options.removePhoto) photo_path = null;

  const row = {
    name: input.name.trim(),
    icon: input.icon,
    status: input.status,
    ingredients: input.ingredients,
    note: input.note.trim() || null,
    recipe: input.recipe.trim() || null,
    source_url: input.source_url.trim() || null,
    ...(photo_path !== undefined ? { photo_path } : {}),
  };

  let id = options.id;
  if (id) {
    const { error } = await supabase()
      .from("ideas")
      .update({ ...row, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
  } else {
    const { data, error } = await supabase()
      .from("ideas")
      .insert({ ...row, times_made: input.status === "made" ? 1 : 0 })
      .select("id")
      .single();
    if (error) throw error;
    id = data.id as string;
  }

  // Tidy up the old photo once the new one is saved (best effort).
  if (photo_path !== undefined && options.oldPhotoPath && options.oldPhotoPath !== photo_path) {
    await supabase().storage.from(BUCKET).remove([options.oldPhotoPath]);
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
  return data as Idea;
}

export async function deleteIdea(idea: Idea): Promise<void> {
  const { error } = await supabase().from("ideas").delete().eq("id", idea.id);
  if (error) throw error;
  if (idea.photo_path) await supabase().storage.from(BUCKET).remove([idea.photo_path]);
}

export async function getPantry(): Promise<string[]> {
  const { data, error } = await supabase().from("pantry").select("items").maybeSingle();
  if (error) throw error;
  return (data?.items as string[] | undefined) ?? [];
}

export async function savePantry(items: string[]): Promise<void> {
  const uid = await userId();
  const { error } = await supabase()
    .from("pantry")
    .upsert({ user_id: uid, items, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export function errorText(err: unknown): string {
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  return "Something went wrong. Try again?";
}

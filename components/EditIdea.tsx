"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { IdeaForm } from "@/components/IdeaForm";
import { errorText, getIdea, photoUrls } from "@/lib/data";
import type { Idea } from "@/lib/types";

export function EditIdea() {
  const { id } = useParams<{ id: string }>();
  const [loaded, setLoaded] = useState<{ idea: Idea | null; url?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const idea = await getIdea(id);
        const urls = idea?.photo_path ? await photoUrls([idea.photo_path]) : {};
        if (!cancelled) setLoaded({ idea, url: idea?.photo_path ? urls[idea.photo_path] : undefined });
      } catch (err) {
        if (!cancelled) setError(errorText(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) return <p className="px-6 py-16 text-sm font-semibold text-bad">{error}</p>;
  if (!loaded) return <p className="py-16 text-center text-sm text-muted">opening the card…</p>;
  if (!loaded.idea) return <p className="py-16 text-center text-sm text-muted">this card isn&apos;t in your box anymore.</p>;
  // a fresh form whenever the saved card changes
  return <IdeaForm key={`${loaded.idea.id}-${loaded.idea.updated_at}`} initial={loaded.idea} initialPhotoUrl={loaded.url} />;
}

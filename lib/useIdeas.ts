"use client";

import { useCallback, useEffect, useState } from "react";
import { errorText, getPantry, listFolders, listIdeas, photoUrls } from "@/lib/data";
import type { Folder, Idea } from "@/lib/types";

type Loaded = {
  ideas: Idea[];
  urls: Record<string, string>;
  pantry: string[];
  folders: Folder[];
  loading: boolean;
  error: string | null;
};

/** Loads every idea (plus photo links and the pantry). Re-runs whenever the screen is shown again. */
export function useKitchen() {
  const [state, setState] = useState<Loaded>({ ideas: [], urls: {}, pantry: [], folders: [], loading: true, error: null });

  const load = useCallback(async () => {
    try {
      const [ideas, pantry, folders] = await Promise.all([listIdeas(), getPantry(), listFolders()]);
      const urls = await photoUrls(ideas.map((i) => i.photo_path));
      setState({ ideas, urls, pantry, folders, loading: false, error: null });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: errorText(err) }));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (!cancelled) await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const setPantry = useCallback((pantry: string[]) => setState((s) => ({ ...s, pantry })), []);

  return { ...state, reload: load, setPantry };
}

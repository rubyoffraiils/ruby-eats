"use client";

import { useCallback, useEffect, useState } from "react";
import { errorText, getPantry, listIdeas, photoUrls } from "@/lib/data";
import type { Idea } from "@/lib/types";

type Loaded = {
  ideas: Idea[];
  urls: Record<string, string>;
  pantry: string[];
  loading: boolean;
  error: string | null;
};

/** Loads every idea (plus photo links and the pantry). Re-runs whenever the screen is shown again. */
export function useKitchen() {
  const [state, setState] = useState<Loaded>({ ideas: [], urls: {}, pantry: [], loading: true, error: null });

  const load = useCallback(async () => {
    try {
      const [ideas, pantry] = await Promise.all([listIdeas(), getPantry()]);
      const urls = await photoUrls(ideas.map((i) => i.photo_path));
      setState({ ideas, urls, pantry, loading: false, error: null });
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

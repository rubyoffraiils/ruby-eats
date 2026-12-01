/** Tiny per-phone settings (which view, which shelves are shut). Never throws. */
export function recall<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`ruby-eats:${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function remember(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(`ruby-eats:${key}`, JSON.stringify(value));
  } catch {
    // private mode or storage full: it just won't be remembered
  }
}

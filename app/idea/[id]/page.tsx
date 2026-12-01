import { Suspense } from "react";
import { IdeaDetail } from "@/components/IdeaDetail";

// Every screen here is a client screen; skip Next's instant-navigation check (dev-only hint).
export const instant = false;

export default function IdeaPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-sm text-muted">finding that card…</p>}>
      <IdeaDetail />
    </Suspense>
  );
}

import { Suspense } from "react";
import { EditIdea } from "@/components/EditIdea";

// Every screen here is a client screen; skip Next's instant-navigation check (dev-only hint).
export const instant = false;

export default function EditIdeaPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-sm text-muted">opening the card…</p>}>
      <EditIdea />
    </Suspense>
  );
}

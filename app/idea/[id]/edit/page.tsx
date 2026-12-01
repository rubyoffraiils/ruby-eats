import { Suspense } from "react";
import { EditIdea } from "@/components/EditIdea";

export default function EditIdeaPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-sm text-muted">opening the card…</p>}>
      <EditIdea />
    </Suspense>
  );
}

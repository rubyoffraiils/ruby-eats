import { Suspense } from "react";
import { IdeaDetail } from "@/components/IdeaDetail";

export default function IdeaPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-sm text-muted">finding that card…</p>}>
      <IdeaDetail />
    </Suspense>
  );
}

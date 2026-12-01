import { Suspense } from "react";
import { BoxTab } from "@/components/BoxTab";

// Every screen here is a client screen; skip Next's instant-navigation check (dev-only hint).
export const instant = false;

export default function RecipeBoxTabPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-sm text-muted">opening the box…</p>}>
      <BoxTab />
    </Suspense>
  );
}

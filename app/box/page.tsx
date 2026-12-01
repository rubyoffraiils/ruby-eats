import { BoxScreen } from "@/components/BoxScreen";

// Every screen here is a client screen; skip Next's instant-navigation check (dev-only hint).
export const instant = false;

export default function RecipeBoxPage() {
  return <BoxScreen />;
}

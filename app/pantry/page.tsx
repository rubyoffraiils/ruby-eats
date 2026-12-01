import { PantryScreen } from "@/components/PantryScreen";

// Every screen here is a client screen; skip Next's instant-navigation check (dev-only hint).
export const instant = false;

export default function PantryPage() {
  return <PantryScreen />;
}

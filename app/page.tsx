import { HomeScreen } from "@/components/HomeScreen";

// Every screen here is a client screen; skip Next's instant-navigation check (dev-only hint).
export const instant = false;

export default function HomePage() {
  return <HomeScreen />;
}

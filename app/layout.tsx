import type { Metadata, Viewport } from "next";
import { Mali } from "next/font/google";
import { AuthGate } from "@/components/AuthGate";
import "./globals.css";

const mali = Mali({
  variable: "--font-mali",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ruby eats",
  description: "a little recipe box for what's in my fridge",
  appleWebApp: { capable: true, title: "ruby eats", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#fbf7ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mali.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}

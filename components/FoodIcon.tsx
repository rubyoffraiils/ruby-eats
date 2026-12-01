import type { ReactNode } from "react";

const INK = "var(--ink)";
const PAPER = "var(--paper)";
const SW = 2.2;

const ICONS = {
  onigiri: (
    <>
      <path d="M24 8c3.5 0 5.5 2 7.5 5l8.5 15c3 5.5-.5 11-6.5 11h-19C8.5 39 5 33.5 8 28l8.5-15c2-3 4-5 7.5-5z" fill={PAPER} stroke={INK} strokeWidth={SW} />
      <rect x="17" y="29" width="14" height="10" rx="1.5" fill={INK} />
    </>
  ),
  toast: (
    <>
      <path d="M10 22c0-7.5 6.5-11 14-11s14 3.5 14 11c0 2-1 3-2 4v10a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V26c-1-1-2-2-2-4z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M14 28h20" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
    </>
  ),
  bake: (
    <>
      <path d="M7 27c0 6.5 7.5 11 17 11s17-4.5 17-11z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <ellipse cx="24" cy="26" rx="17" ry="6.5" fill={PAPER} stroke={INK} strokeWidth={SW} />
    </>
  ),
  bowl: (
    <>
      <path d="M7.5 24h33c0 8.5-7.5 14.5-16.5 14.5S7.5 32.5 7.5 24z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <circle cx="18" cy="19.5" r="4" fill={PAPER} stroke={INK} strokeWidth={2} />
      <circle cx="28" cy="19" r="4" fill={PAPER} stroke={INK} strokeWidth={2} />
    </>
  ),
  sandwich: (
    <>
      <path d="M8 37L24 10l16 27z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M14 31h20" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
    </>
  ),
  egg: (
    <>
      <path d="M12 16c4-7 15-8 21-3 6 3 9 11 5 17-3 6-11 9-18 7-8-2-13-8-11-14 1-3 1-5 3-7z" fill={PAPER} stroke={INK} strokeWidth={SW} />
      <circle cx="24" cy="25" r="6" fill="var(--butter)" stroke={INK} strokeWidth={2} />
    </>
  ),
  noodles: (
    <>
      <path d="M30 6l-6 18M36 8l-8 16" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      <path d="M7.5 24h33c0 8.5-7.5 14.5-16.5 14.5S7.5 32.5 7.5 24z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M14 30c2-2 4 2 6 0s4 2 6 0 4 2 6 0" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  soup: (
    <>
      <path d="M18 8c-3 3 3 5 0 8M26 8c-3 3 3 5 0 8" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <path d="M7.5 22h33c0 9-7.5 16-16.5 16S7.5 31 7.5 22z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    </>
  ),
  salad: (
    <>
      <path d="M14 22c-2-6 4-10 8-6 1-6 9-6 10 0 4-3 9 1 6 6" fill={PAPER} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M7.5 23h33c0 8.5-7.5 15-16.5 15S7.5 31.5 7.5 23z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
    </>
  ),
  kimbap: (
    <>
      <circle cx="24" cy="24" r="14" fill={INK} />
      <circle cx="24" cy="24" r="10.5" fill={PAPER} />
      <circle cx="24" cy="24" r="3" fill="var(--pink)" />
    </>
  ),
  cake: (
    <>
      <path d="M8 34l30-14v14z" fill={PAPER} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M8 34h30M14 31l24-11" stroke={INK} strokeWidth={1.8} />
      <circle cx="34" cy="15" r="3" fill="var(--pink)" stroke={INK} strokeWidth={1.8} />
    </>
  ),
  apple: (
    <>
      <path d="M24 14c-6-4-16-2-16 10 0 10 8 18 12 18 2 0 3-1 4-1s2 1 4 1c4 0 12-8 12-18 0-12-10-14-16-10z" fill="var(--pink)" stroke={INK} strokeWidth={SW} />
      <path d="M24 14c0-4 2-6 4-8" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconKey = keyof typeof ICONS;
export const ICON_KEYS = Object.keys(ICONS) as IconKey[];

export function FoodIcon({ name, size = 34 }: { name: string; size?: number }) {
  const key = (name in ICONS ? name : "onigiri") as IconKey;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {ICONS[key]}
    </svg>
  );
}

const TINTS = ["var(--pink)", "var(--blue)", "var(--butter)", "var(--sage)"];

/** A soft colour that always stays the same for a given idea. */
export function tintFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return TINTS[Math.abs(h) % TINTS.length];
}

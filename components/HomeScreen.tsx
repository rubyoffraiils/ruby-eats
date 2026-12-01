"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { TabRow } from "@/components/TabRow";
import { IdeaCard, IdeaRow } from "@/components/IdeaRow";
import { signOut } from "@/components/AuthGate";
import { matchesQuery, splitQuery } from "@/lib/ingredients";
import { recall, remember } from "@/lib/remember";
import { useKitchen } from "@/lib/useIdeas";

type Filter = "all" | "made" | "try";
type View = "list" | "grid";

export function HomeScreen() {
  const { ideas, urls, folders, loading, error } = useKitchen();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [folder, setFolder] = useState("all");
  const [view, setView] = useState<View>(() => (recall<View>("home-view", "list") === "grid" ? "grid" : "list"));
  // a folder deleted somewhere else falls back to "all"
  const activeFolder = folder === "all" || folders.some((f) => f.id === folder) ? folder : "all";
  const folderName = folders.find((f) => f.id === activeFolder)?.name;

  const terms = useMemo(() => splitQuery(query), [query]);

  const results = useMemo(() => {
    return ideas.filter((idea) => {
      if (filter !== "all" && idea.status !== filter) return false;
      if (activeFolder !== "all" && !idea.folder_ids.includes(activeFolder)) return false;
      if (terms.length === 0) return true;
      // every typed ingredient has to show up (in the ingredients or the name)
      return terms.every(
        (t) => idea.ingredients.some((ing) => matchesQuery(ing, t)) || matchesQuery(idea.name, t),
      );
    });
  }, [ideas, terms, filter, activeFolder]);

  const highlight = (ing: string) => terms.some((t) => matchesQuery(ing, t));

  return (
    <main className="mx-auto max-w-md px-[22px] pt-[26px]">
      <div className="flex items-center justify-between text-[13px] text-muted">
        <span className="font-semibold">ruby&apos;s kitchen</span>
        <span className="flex items-center gap-3">
          <span>
            {ideas.length} idea{ideas.length === 1 ? "" : "s"}
          </span>
          <button type="button" onClick={() => signOut()} className="min-h-8 underline">
            sign out
          </button>
        </span>
      </div>

      <h1 className="mt-3.5 text-[30px] font-bold leading-[1.05]">what do you have?</h1>

      <label className="mt-3.5 flex h-12 items-center gap-2.5 rounded-[14px] border-[1.3px] border-ink bg-paper pl-3.5 pr-1.5">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="tuna, rice…"
          aria-label="Search by ingredient"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent text-[17px] font-semibold outline-none placeholder:font-medium placeholder:text-muted/70"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="flex h-9 w-9 items-center justify-center"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </label>

      <TabRow folders={folders} ideas={ideas} selected={activeFolder} onSelect={setFolder} />

      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="flex gap-[18px] text-[15px]">
          <span className="underline-mark flex min-h-10 items-center font-bold">by ingredient</span>
          <Link href="/pantry" className="flex min-h-10 items-center font-semibold text-muted">
            from my pantry
          </Link>
        </div>
        <div className="flex flex-none overflow-hidden rounded-[10px] border-[1.3px] border-ink" role="group" aria-label="View">
          {(["list", "grid"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setView(v);
                remember("home-view", v);
              }}
              aria-pressed={view === v}
              aria-label={v === "list" ? "List view" : "Gallery view"}
              className={`flex h-[30px] w-[34px] items-center justify-center ${v === "grid" ? "border-l-[1.3px] border-ink" : ""} ${
                view === v ? "bg-pink" : "opacity-45"
              }`}
            >
              {v === "list" ? <ListIcon /> : <GridIcon />}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-bold">
          {terms.length > 0
            ? `${results.length} idea${results.length === 1 ? "" : "s"} with ${terms.join(" + ")}${folderName ? ` in ${folderName}` : ""}`
            : `${folderName ?? (filter === "all" ? "all ideas" : "")}${folderName && filter !== "all" ? " · " : ""}${
                filter === "made" ? "made it" : filter === "try" ? "want to try" : ""
              }`}
        </span>
        <div className="flex flex-none gap-1.5 whitespace-nowrap text-[13px] font-semibold">
          {(["all", "made", "try"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`min-h-9 px-1 ${filter === f ? "underline" : "text-muted"}`}
              aria-pressed={filter === f}
            >
              {f === "try" ? "to try" : f}
            </button>
          ))}
        </div>
      </div>

      <div className="dashed-t mt-2">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted">opening the recipe box…</p>
        ) : error ? (
          <p className="py-8 text-sm font-semibold text-bad">{error}</p>
        ) : ideas.length === 0 ? (
          <Empty title="your recipe box is empty" body="add the first thing you love to make (or want to try)." />
        ) : results.length === 0 && folderName && terms.length === 0 && filter === "all" ? (
          <Empty title={`nothing in ${folderName} yet`} body="open a recipe, tap edit, and file it under this folder." />
        ) : results.length === 0 ? (
          <Empty
            title={
              terms.length
                ? `no ${filter === "made" ? "made-it " : filter === "try" ? "to-try " : ""}ideas with ${terms.join(" + ")}${folderName ? ` in ${folderName}` : ""} yet`
                : "nothing here yet"
            }
            body="maybe it's time for a new one?"
          />
        ) : (
          view === "grid" ? (
            <div className="grid grid-cols-2 gap-3 pt-3">
              {results.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} url={idea.photo_path ? urls[idea.photo_path] : undefined} />
              ))}
            </div>
          ) : (
            results.map((idea) => (
              <IdeaRow key={idea.id} idea={idea} url={idea.photo_path ? urls[idea.photo_path] : undefined} highlight={highlight} />
            ))
          )
        )}
      </div>

      <BottomNav active="ideas" />
    </main>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      <p className="text-base font-bold">{title}</p>
      <p className="text-sm text-muted">{body}</p>
      <Link href="/new" className="mt-2 rounded-2xl border-[1.3px] border-ink bg-pink px-5 py-3 text-[15px] font-bold">
        add an idea
      </Link>
    </div>
  );
}

function ListIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4.5" cy="6" r="1.2" fill="var(--ink)" />
      <circle cx="4.5" cy="12" r="1.2" fill="var(--ink)" />
      <circle cx="4.5" cy="18" r="1.2" fill="var(--ink)" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="2" />
      <rect x="13" y="4" width="7" height="7" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
      <rect x="13" y="13" width="7" height="7" rx="2" />
    </svg>
  );
}

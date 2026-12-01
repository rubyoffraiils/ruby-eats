"use client";

import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { errorText } from "@/lib/data";

const UserContext = createContext<User | null>(null);

export function useUser(): User | null {
  return useContext(UserContext);
}

export function signOut() {
  return supabase().auth.signOut();
}

type State = { status: "loading" } | { status: "out" } | { status: "in"; user: User } | { status: "error"; message: string };

const MISSING_SETTINGS =
  !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ? "Add your Supabase URL and publishable key to .env.local, then restart `npm run dev`."
    : null;

export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(
    MISSING_SETTINGS ? { status: "error", message: MISSING_SETTINGS } : { status: "loading" },
  );

  useEffect(() => {
    if (MISSING_SETTINGS) return;
    const client = supabase();
    client.auth.getSession().then(({ data }) => {
      setState(data.session ? { status: "in", user: data.session.user } : { status: "out" });
    });
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setState(session ? { status: "in", user: session.user } : { status: "out" });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (state.status === "in") {
    return <UserContext.Provider value={state.user}>{children}</UserContext.Provider>;
  }
  if (state.status === "loading") {
    return (
      <main className="flex min-h-dvh items-center justify-center text-muted">
        <p className="text-sm font-semibold">warming up the kitchen…</p>
      </main>
    );
  }
  if (state.status === "error") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 px-6">
        <h1 className="text-2xl font-bold">almost there</h1>
        <p className="text-sm text-muted">{state.message}</p>
      </main>
    );
  }
  return <SignIn />;
}

function SignIn() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "in") {
        const { error } = await supabase().auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase().auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) setMessage("check your email for a confirmation link, then come back and sign in.");
      }
    } catch (err) {
      setMessage(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <h1 className="text-4xl font-bold leading-none">ruby eats</h1>
      <p className="mt-3 text-[15px] text-muted">ok ruby figure out what to eat</p>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-4 rounded-[22px] border-[1.3px] border-ink bg-pink p-4">
        <div className="flex flex-col gap-4 rounded-[14px] border-[1.3px] border-ink bg-paper p-4">
          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-bold">email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 border-b-[1.3px] border-ink bg-transparent text-[17px] font-semibold outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[13px] font-bold">password</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 border-b-[1.3px] border-ink bg-transparent text-[17px] font-semibold outline-none"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="h-[52px] rounded-2xl border-[1.3px] border-ink bg-sage text-[16px] font-bold disabled:opacity-60"
        >
          {busy ? "one sec…" : mode === "in" ? "sign in" : "make my account"}
        </button>
      </form>

      {message && <p className="mt-4 text-sm font-semibold">{message}</p>}

      <button
        type="button"
        onClick={() => {
          setMode(mode === "in" ? "up" : "in");
          setMessage(null);
        }}
        className="mt-6 min-h-11 self-center text-sm font-semibold underline"
      >
        {mode === "in" ? "first time? make an account" : "already have an account? sign in"}
      </button>
    </main>
  );
}

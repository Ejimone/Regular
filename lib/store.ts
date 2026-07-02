"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { defaultState } from "./constitution";
import type { AppState, SyncStatus } from "./types";

const LS_KEY = "regular-state-v1";
const PUSH_DEBOUNCE_MS = 1500;

function loadLocal(): AppState | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.v !== 1) return null;
    return parsed as AppState;
  } catch {
    return null;
  }
}

function saveLocal(s: AppState) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s));
  } catch {
    /* storage full or unavailable — state still lives in memory */
  }
}

/**
 * Local-first state: localStorage is the working copy and updates instantly;
 * every change is debounce-pushed to Supabase (anonymous user, single jsonb row).
 * On load, whichever side has the newer updatedAt wins.
 */
export function useRegularState() {
  const [state, setState] = useState<AppState | null>(null);
  const [sync, setSync] = useState<SyncStatus>("local");
  const userIdRef = useRef<string | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef<AppState | null>(null);

  const push = useCallback(async (s: AppState) => {
    if (!userIdRef.current) return;
    setSync("syncing");
    const { error } = await supabase.from("regular_state").upsert({
      user_id: userIdRef.current,
      state: s,
      updated_at: new Date().toISOString(),
    });
    setSync(error ? (navigator.onLine ? "error" : "offline") : "synced");
  }, []);

  const schedulePush = useCallback(
    (s: AppState) => {
      latestRef.current = s;
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(() => {
        if (latestRef.current) void push(latestRef.current);
      }, PUSH_DEBOUNCE_MS);
    },
    [push]
  );

  useEffect(() => {
    const local = loadLocal() ?? defaultState();
    latestRef.current = local;
    setState(local);
    saveLocal(local);

    (async () => {
      try {
        setSync("syncing");
        let session = (await supabase.auth.getSession()).data.session;
        if (!session) {
          const { data, error } = await supabase.auth.signInAnonymously();
          if (error) throw error;
          session = data.session;
        }
        if (!session) throw new Error("no session");
        userIdRef.current = session.user.id;

        const { data: row, error } = await supabase
          .from("regular_state")
          .select("state")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (error) throw error;

        const remote = row?.state as AppState | undefined;
        const current = latestRef.current!;
        if (remote?.v === 1 && remote.updatedAt > current.updatedAt) {
          latestRef.current = remote;
          setState(remote);
          saveLocal(remote);
          setSync("synced");
        } else {
          await push(current);
        }
      } catch {
        setSync(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error");
      }
    })();

    const onOnline = () => {
      if (latestRef.current && userIdRef.current) void push(latestRef.current);
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback(
    (fn: (s: AppState) => AppState) => {
      setState((prev) => {
        if (!prev) return prev;
        const next = { ...fn(prev), updatedAt: Date.now() };
        latestRef.current = next;
        saveLocal(next);
        schedulePush(next);
        return next;
      });
    },
    [schedulePush]
  );

  return { state, update, sync };
}

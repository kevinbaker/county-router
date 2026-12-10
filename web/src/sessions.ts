/**
 * Saved planning sessions, kept in localStorage so a reload or a closed tab doesn't lose
 * the stop list, hand-placed pins or the planned route.
 *
 * Each session is stored under its own key, with a small index of names and dates beside
 * it, so saving after every change rewrites only the session being worked on.
 */

export type SessionMeta = {
  id: string;
  name: string;
  /** Last change, ms since the epoch. */
  updated: number;
  stops: number;
  routed: boolean;
};

const INDEX_KEY = "sessions";
const CURRENT_KEY = "session-current";
const PREFIX = "session:";
/** Older sessions beyond this many are dropped. */
const MAX_SESSIONS = 20;

/** Newest first. */
export function listSessions(): SessionMeta[] {
  try {
    const list = JSON.parse(localStorage.getItem(INDEX_KEY) ?? "[]");
    return Array.isArray(list) ? (list as SessionMeta[]).sort((a, b) => b.updated - a.updated) : [];
  } catch {
    return [];
  }
}

export function loadSession(id: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + id) ?? "null");
  } catch {
    return null;
  }
}

/**
 * Saves a session and moves it to the top of the list. When storage is full, the oldest
 * other sessions are dropped until it fits.
 */
export function saveSession(meta: SessionMeta, data: unknown) {
  const json = JSON.stringify(data);
  let list = [meta, ...listSessions().filter((s) => s.id !== meta.id)];
  for (const old of list.splice(MAX_SESSIONS)) remove(PREFIX + old.id);
  for (;;) {
    try {
      localStorage.setItem(PREFIX + meta.id, json);
      localStorage.setItem(INDEX_KEY, JSON.stringify(list));
      return;
    } catch {
      if (list.length <= 1) return;
      const old = list.pop()!;
      remove(PREFIX + old.id);
    }
  }
}

export function deleteSession(id: string) {
  remove(PREFIX + id);
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(listSessions().filter((s) => s.id !== id)));
  } catch {}
  if (currentSessionId() === id) setCurrentSessionId(null);
}

/** The session open when the page was last used, to reopen on load. */
export function currentSessionId(): string | null {
  try {
    return localStorage.getItem(CURRENT_KEY);
  } catch {
    return null;
  }
}

export function setCurrentSessionId(id: string | null) {
  try {
    if (id) localStorage.setItem(CURRENT_KEY, id);
    else localStorage.removeItem(CURRENT_KEY);
  } catch {}
}

export function newSessionId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function remove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

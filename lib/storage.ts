/** Versioned, typed localStorage wrapper. Values stored as { v, data }. */

const CURRENT_VERSION = 1;

interface Envelope<T> {
  v: number;
  data: T;
}

export function loadStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const envelope = JSON.parse(raw) as Envelope<T>;
    if (typeof envelope !== "object" || envelope === null || envelope.v !== CURRENT_VERSION) {
      return fallback;
    }
    return envelope.data;
  } catch {
    return fallback;
  }
}

export function saveStored<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify({ v: CURRENT_VERSION, data }));
  } catch {
    // storage full or unavailable — drop silently, the app keeps working in-memory
  }
}

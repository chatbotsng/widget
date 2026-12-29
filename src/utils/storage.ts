/**
 * Safe web storage helper for non-sensitive UI state ONLY (e.g., open/closed).
 * Never stores authentication tokens, emails, or personal data.
 */

export interface StoredWidgetState {
  open: boolean;
  greetingDismissed?: boolean;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readWidgetState(key: string): StoredWidgetState | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;

    const record = parsed as Record<string, unknown>;
    if (typeof record["open"] !== "boolean") return null;

    const result: StoredWidgetState = { open: record["open"] };
    if (typeof record["greetingDismissed"] === "boolean") {
      result.greetingDismissed = record["greetingDismissed"];
    }
    return result;
  } catch {
    return null;
  }
}

export function writeWidgetState(key: string, state: StoredWidgetState): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(key, JSON.stringify(state));
  } catch {
    // Ignore quota / privacy mode errors.
  }
}

export function removeWidgetState(key: string): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(key);
  } catch {
    // Ignore errors.
  }
}

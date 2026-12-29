/**
 * Minimal DOM helpers with safe text/attribute assignment and reference-counted
 * body scroll locking for multiple independent widget instances on mobile.
 */

const scrollLockOwners = new Set<string>();
let savedBodyOverflow: string | null = null;
let savedDocOverflow: string | null = null;
let savedBodyOverscroll: string | null = null;

export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options?: {
    className?: string;
    attrs?: Record<string, string>;
    text?: string;
  }
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (options?.className) {
    el.className = options.className;
  }
  if (options?.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) {
      el.setAttribute(key, value);
    }
  }
  if (options?.text !== undefined) {
    el.textContent = options.text;
  }
  return el;
}

/**
 * Locks background scrolling while at least one widget is open in mobile full-screen mode.
 * Reference-counted per instance ID so destroying/closing one instance never unlocks another.
 */
export function lockBodyScroll(ownerId: string): void {
  if (typeof document === "undefined") return;
  if (scrollLockOwners.has(ownerId)) return;

  if (scrollLockOwners.size === 0) {
    savedBodyOverflow = document.body.style.overflow;
    savedDocOverflow = document.documentElement.style.overflow;
    savedBodyOverscroll = document.body.style.overscrollBehavior;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
  }
  scrollLockOwners.add(ownerId);
}

/**
 * Releases this instance's scroll lock and restores host styles when no locks remain.
 */
export function unlockBodyScroll(ownerId: string): void {
  if (typeof document === "undefined") return;
  if (!scrollLockOwners.delete(ownerId)) return;

  if (scrollLockOwners.size === 0) {
    document.body.style.overflow = savedBodyOverflow ?? "";
    document.documentElement.style.overflow = savedDocOverflow ?? "";
    document.body.style.overscrollBehavior = savedBodyOverscroll ?? "";
    savedBodyOverflow = null;
    savedDocOverflow = null;
    savedBodyOverscroll = null;
  }
}

export function onDomReady(callback: () => void): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }
  if (document.readyState === "loading") {
    const handler = () => {
      document.removeEventListener("DOMContentLoaded", handler);
      callback();
    };
    document.addEventListener("DOMContentLoaded", handler, { once: true });
    return () => document.removeEventListener("DOMContentLoaded", handler);
  }
  callback();
  return () => {};
}

export function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

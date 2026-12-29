import type { LifecycleState } from "./types";

/**
 * Tracks a single widget instance's lifecycle transitions and prevents
 * duplicate initialization or operations after destruction.
 */
export class Lifecycle {
  private _state: LifecycleState = "idle";
  private cleanups: Array<() => void> = [];

  get state(): LifecycleState {
    return this._state;
  }

  get isInitialized(): boolean {
    return this._state === "initializing" || this._state === "mounted";
  }

  get isMounted(): boolean {
    return this._state === "mounted";
  }

  get isDestroyed(): boolean {
    return this._state === "destroyed";
  }

  markInitializing(): boolean {
    if (this._state !== "idle") {
      return false;
    }
    this._state = "initializing";
    return true;
  }

  markMounted(): void {
    if (this._state !== "destroyed") {
      this._state = "mounted";
    }
  }

  markError(): void {
    if (this._state !== "destroyed") {
      this._state = "error";
    }
  }

  addCleanup(fn: () => void): void {
    if (this._state === "destroyed") {
      try {
        fn();
      } catch {
        // Ignore cleanup errors after destroy.
      }
      return;
    }
    this.cleanups.push(fn);
  }

  destroy(): void {
    if (this._state === "destroyed") {
      return;
    }
    this._state = "destroyed";

    // Execute cleanups in LIFO order.
    const tasks = this.cleanups.splice(0).reverse();
    for (const fn of tasks) {
      try {
        fn();
      } catch {
        // Ensure every remaining cleanup still executes.
      }
    }
  }
}

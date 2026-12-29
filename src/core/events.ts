import type {
  AnyEventHandler,
  ChatbotNgEventHandler,
  ChatbotNgEventMap,
  ChatbotNgEventName,
} from "./types";

/**
 * Lightweight, instance-scoped typed event emitter.
 *
 * Each ChatbotNg instance creates its own EventEmitter so listeners never
 * leak across instances and are completely cleared on destroy().
 */
export class EventEmitter {
  private listeners = new Map<ChatbotNgEventName, Set<AnyEventHandler>>();

  on<K extends ChatbotNgEventName>(
    event: K,
    handler: ChatbotNgEventHandler<K>
  ): void {
    if (typeof handler !== "function") {
      throw new TypeError("ChatbotNg: event handler must be a function.");
    }
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as AnyEventHandler);
  }

  off<K extends ChatbotNgEventName>(
    event: K,
    handler?: ChatbotNgEventHandler<K>
  ): void {
    if (!handler) {
      this.listeners.delete(event);
      return;
    }
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as AnyEventHandler);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends ChatbotNgEventName>(
    event: K,
    ...args: ChatbotNgEventMap[K] extends void ? [] : [payload: ChatbotNgEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;

    // Snapshot so handlers calling on/off during dispatch stay safe.
    const snapshot = Array.from(set);
    for (const handler of snapshot) {
      try {
        handler(...args);
      } catch (err) {
        // Never allow a user callback exception to break widget lifecycle.
        if (typeof console !== "undefined" && typeof console.error === "function") {
          console.error(`[ChatbotNg] Error in "${event}" event listener:`, err);
        }
      }
    }
  }

  listenerCount(event: ChatbotNgEventName): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  removeAllListeners(): void {
    this.listeners.clear();
  }
}

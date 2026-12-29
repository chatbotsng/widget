import {
  BRIDGE_SOURCE,
  BRIDGE_VERSION,
  type BridgeMessage,
  type InboundMessageType,
  type OutboundMessageType,
} from "../core/types";

const ALLOWED_INBOUND_TYPES = new Set<InboundMessageType>([
  "ready",
  "open",
  "close",
  "conversation:started",
  "unread",
  "loading",
  "resize",
  "error",
]);

export type ValidatedInboundMessage =
  | { type: "ready" }
  | { type: "open" }
  | { type: "close" }
  | { type: "conversation:started"; payload: { conversationId?: string } }
  | { type: "unread"; payload: { count: number } }
  | { type: "loading"; payload: { loading: boolean } }
  | { type: "resize"; payload: { width?: number; height?: number } }
  | { type: "error"; payload: { message: string } };

/**
 * Pure validator for inbound postMessage payloads.
 * Strictly checks envelope source, version, type allowlist, and field bounds.
 * Returns null for any unrecognized, malformed, or unsafe message.
 */
export function parseBridgeMessage(data: unknown): ValidatedInboundMessage | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return null;
  }

  const record = data as Record<string, unknown>;
  if (record["source"] !== BRIDGE_SOURCE || record["version"] !== BRIDGE_VERSION) {
    return null;
  }

  const rawType = record["type"];
  if (typeof rawType !== "string" || !ALLOWED_INBOUND_TYPES.has(rawType as InboundMessageType)) {
    return null;
  }

  const type = rawType as InboundMessageType;
  const payload =
    record["payload"] && typeof record["payload"] === "object" && !Array.isArray(record["payload"])
      ? (record["payload"] as Record<string, unknown>)
      : {};

  switch (type) {
    case "ready":
      return { type: "ready" };
    case "open":
      return { type: "open" };
    case "close":
      return { type: "close" };
    case "conversation:started": {
      const result: { conversationId?: string } = {};
      if (typeof payload["conversationId"] === "string") {
        result.conversationId = payload["conversationId"].slice(0, 128);
      }
      return { type: "conversation:started", payload: result };
    }
    case "unread": {
      const rawCount = payload["count"];
      if (typeof rawCount === "boolean") {
        return { type: "unread", payload: { count: rawCount ? 1 : 0 } };
      }
      if (typeof rawCount !== "number" || !Number.isFinite(rawCount)) {
        return null;
      }
      const count = Math.min(999, Math.max(0, Math.floor(rawCount)));
      return { type: "unread", payload: { count } };
    }
    case "loading": {
      if (typeof payload["loading"] !== "boolean") {
        return null;
      }
      return { type: "loading", payload: { loading: payload["loading"] } };
    }
    case "resize": {
      const dims: { width?: number; height?: number } = {};
      if (typeof payload["width"] === "number" && Number.isFinite(payload["width"])) {
        dims.width = Math.min(960, Math.max(280, Math.round(payload["width"])));
      }
      if (typeof payload["height"] === "number" && Number.isFinite(payload["height"])) {
        dims.height = Math.min(1080, Math.max(320, Math.round(payload["height"])));
      }
      return { type: "resize", payload: dims };
    }
    case "error": {
      const message =
        typeof payload["message"] === "string" && payload["message"].trim().length > 0
          ? payload["message"].trim().slice(0, 300)
          : "An error occurred inside the embedded chat.";
      return { type: "error", payload: { message } };
    }
  }
}

export interface BridgeOptions {
  /** Expected origin of the embedded iframe (strictly verified on every message). */
  targetOrigin: string;
  /** Returns the current iframe contentWindow to verify event.source. */
  getTargetWindow: () => Window | null;
  /** Called only when origin, source window, envelope, and payload all pass validation. */
  onMessage: (message: ValidatedInboundMessage) => void;
}

/**
 * Instance-scoped, origin-verified postMessage bridge between the host widget
 * and the Chatbots.ng `/embed` iframe.
 */
export class IframeBridge {
  private targetOrigin: string;
  private getTargetWindow: () => Window | null;
  private onMessage: (message: ValidatedInboundMessage) => void;
  private listener: (event: MessageEvent) => void;
  private attached = false;

  constructor(options: BridgeOptions) {
    this.targetOrigin = options.targetOrigin;
    this.getTargetWindow = options.getTargetWindow;
    this.onMessage = options.onMessage;

    this.listener = (event: MessageEvent) => {
      // Strict origin check
      if (event.origin !== this.targetOrigin) {
        return;
      }
      // Strict source window check (ensures message comes from THIS instance's iframe)
      const expectedWindow = this.getTargetWindow();
      if (!expectedWindow || event.source !== expectedWindow) {
        return;
      }
      const parsed = parseBridgeMessage(event.data);
      if (!parsed) {
        return;
      }
      this.onMessage(parsed);
    };
  }

  attach(): void {
    if (this.attached || typeof window === "undefined") {
      return;
    }
    window.addEventListener("message", this.listener);
    this.attached = true;
  }

  updateOrigin(nextOrigin: string): void {
    this.targetOrigin = nextOrigin;
  }

  send<P = unknown>(type: OutboundMessageType, payload?: P): void {
    const targetWindow = this.getTargetWindow();
    if (!targetWindow) {
      return;
    }
    const message: BridgeMessage<OutboundMessageType, P> = {
      source: BRIDGE_SOURCE,
      version: BRIDGE_VERSION,
      type,
    };
    if (payload !== undefined) {
      message.payload = payload;
    }
    try {
      // Never use "*" as targetOrigin.
      targetWindow.postMessage(message, this.targetOrigin);
    } catch {
      // Ignore transient cross-origin post errors before navigation completes.
    }
  }

  destroy(): void {
    if (!this.attached || typeof window === "undefined") {
      return;
    }
    window.removeEventListener("message", this.listener);
    this.attached = false;
  }
}

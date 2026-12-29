/**
 * Core public types for ChatbotNg.
 *
 * These interfaces form the stable contract shared by the vanilla JS/TS core
 * and future thin framework adapters (@chatbotng/react, @chatbotng/vue,
 * @chatbotng/angular, WordPress plugin, and @chatbotng/react-native).
 */

export type WidgetPosition = "bottom-right" | "bottom-left";

export type WidgetTheme = "light" | "dark" | "system";

export type LauncherIcon = "chat" | "message" | "sparkle" | "support" | "help";

export type LauncherSize = "small" | "medium" | "large";

export interface OffsetOptions {
  /** Horizontal distance from the nearest viewport edge in pixels. */
  x?: number;
  /** Vertical distance from the bottom viewport edge in pixels. */
  y?: number;
}

export interface AppearanceOptions {
  /** Visual theme for the launcher, greeting bubble, and popup chrome. */
  theme?: WidgetTheme;
  /** Primary brand color (hex, rgb/rgba, or hsl/hsla). */
  primaryColor?: string;
  /** Optional explicit icon color; auto-computed for contrast when omitted. */
  iconColor?: string;
  /** Built-in inline SVG launcher icon. */
  launcherIcon?: LauncherIcon;
  /** Launcher button size preset. */
  size?: LauncherSize;
  /** Optional notification badge (true for dot, positive integer for count). */
  badge?: number | boolean;
  /** z-index applied to the shadow host container. */
  zIndex?: number;
  /** Viewport edge offset in pixels. */
  offset?: OffsetOptions;
}

export interface PopupOptions {
  /** Desktop popup width in pixels. */
  width?: number;
  /** Desktop popup height in pixels. */
  height?: number;
  /** Expand popup to full-screen on narrow mobile viewports. */
  mobileFullScreen?: boolean;
  /** Viewport width (px) at or below which mobile full-screen mode activates. */
  mobileBreakpoint?: number;
  /** Optional title displayed in the popup header bar. */
  title?: string;
  /** Optional subtitle displayed beneath the popup header title. */
  subtitle?: string;
  /** Whether to render the lightweight header chrome with close/minimize button. */
  showHeader?: boolean;
  /** Corner radius in pixels for desktop popup. */
  borderRadius?: number;
}

export interface BehaviorOptions {
  /** Automatically open the popup upon initialization. */
  autoOpen?: boolean;
  /** Show the optional greeting bubble above the closed launcher. */
  showGreeting?: boolean;
  /** Greeting message displayed in the bubble when showGreeting is enabled. */
  greetingMessage?: string;
  /** Persist non-sensitive UI open/closed state in web storage. */
  rememberState?: boolean;
  /** Defer iframe creation until the widget is first opened. */
  lazyLoad?: boolean;
  /** Allow closing the popup with the Escape key. */
  closeOnEscape?: boolean;
}

/**
 * Configuration passed to `new ChatbotNg(config)`.
 * `theme` at the top level is accepted as a convenient shorthand for `appearance.theme`.
 */
export interface ChatbotNgOptions {
  /** Public Chatbots.ng chatbot URL (required). `/embed` is appended safely. */
  url: string;
  /** Optional stable instance identifier for storage scoping and DOM attributes. */
  id?: string;
  /** Corner position for the launcher and popup. */
  position?: WidgetPosition;
  /** Shorthand alias for `appearance.theme`. */
  theme?: WidgetTheme;
  /** Hide the built-in floating launcher when using a custom trigger button. */
  hideLauncher?: boolean;
  /** Accessible label prefix for launcher and popup controls. */
  ariaLabel?: string;
  /** Appearance customization options. */
  appearance?: AppearanceOptions;
  /** Popup window sizing and layout options. */
  popup?: PopupOptions;
  /** Widget behavior options. */
  behavior?: BehaviorOptions;
}

/** Partial configuration accepted by `chatbot.update(...)`. */
export interface ChatbotNgUpdateOptions {
  /** Optional new chatbot URL (reloads iframe cleanly if changed). */
  url?: string;
  position?: WidgetPosition;
  theme?: WidgetTheme;
  hideLauncher?: boolean;
  ariaLabel?: string;
  appearance?: Partial<AppearanceOptions>;
  popup?: Partial<PopupOptions>;
  behavior?: Partial<BehaviorOptions>;
}

/** Fully resolved, validated, and immutable-by-convention configuration. */
export interface ResolvedConfig {
  url: string;
  embedUrl: string;
  origin: string;
  id: string;
  position: WidgetPosition;
  hideLauncher: boolean;
  ariaLabel: string;
  appearance: {
    theme: WidgetTheme;
    primaryColor: string;
    iconColor: string;
    launcherIcon: LauncherIcon;
    size: LauncherSize;
    badge: number | boolean;
    zIndex: number;
    offset: {
      x: number;
      y: number;
    };
  };
  popup: {
    width: number;
    height: number;
    mobileFullScreen: boolean;
    mobileBreakpoint: number;
    title: string;
    subtitle: string;
    showHeader: boolean;
    borderRadius: number;
  };
  behavior: {
    autoOpen: boolean;
    showGreeting: boolean;
    greetingMessage: string;
    rememberState: boolean;
    lazyLoad: boolean;
    closeOnEscape: boolean;
  };
}

/** Events emitted by a ChatbotNg instance. */
export interface ChatbotNgEventMap {
  open: void;
  close: void;
  ready: void;
  error: Error;
  "conversation:started": { conversationId?: string };
  unread: { count: number };
  loading: { loading: boolean };
  resize: { width?: number; height?: number };
  update: ResolvedConfig;
  destroy: void;
}

export type ChatbotNgEventName = keyof ChatbotNgEventMap;

export type ChatbotNgEventHandler<K extends ChatbotNgEventName> =
  ChatbotNgEventMap[K] extends void
    ? () => void
    : (payload: ChatbotNgEventMap[K]) => void;

export type AnyEventHandler = (...args: any[]) => void;

/** Lifecycle states for a ChatbotNg instance. */
export type LifecycleState =
  | "idle"
  | "initializing"
  | "mounted"
  | "destroyed"
  | "error";

/** Versioned postMessage envelope exchanged with the Chatbots.ng embed iframe. */
export const BRIDGE_SOURCE = "chatbotng" as const;
export const BRIDGE_VERSION = 1 as const;

export type InboundMessageType =
  | "ready"
  | "open"
  | "close"
  | "conversation:started"
  | "unread"
  | "loading"
  | "resize"
  | "error";

export type OutboundMessageType =
  | "host:ready"
  | "host:open"
  | "host:close"
  | "host:theme"
  | "host:update";

export interface BridgeMessage<T extends string = string, P = unknown> {
  source: typeof BRIDGE_SOURCE;
  version: typeof BRIDGE_VERSION;
  type: T;
  payload?: P;
}

import { ChatbotNg } from "./core/ChatbotNg";

// Public named export (primary module API) and default export for convenience.
export { ChatbotNg };
export default ChatbotNg;

// Public configuration, event, and protocol types for TypeScript & future framework adapters.
export type {
  AppearanceOptions,
  BehaviorOptions,
  BridgeMessage,
  ChatbotNgEventHandler,
  ChatbotNgEventMap,
  ChatbotNgEventName,
  ChatbotNgOptions,
  ChatbotNgUpdateOptions,
  InboundMessageType,
  LauncherIcon,
  LauncherSize,
  LifecycleState,
  OffsetOptions,
  OutboundMessageType,
  PopupOptions,
  ResolvedConfig,
  WidgetPosition,
  WidgetTheme,
} from "./core/types";

export { BRIDGE_SOURCE, BRIDGE_VERSION } from "./core/types";

// Pure utilities reusable by future adapters (e.g., React Native WebView).
export { buildEmbedUrl } from "./utils/url";
export type { NormalizedEmbedUrl } from "./utils/url";
export { DEFAULT_CONFIG } from "./core/config";

// Expose globally for standalone CDN <script src="..."> usage.
declare global {
  interface Window {
    ChatbotNg?: typeof ChatbotNg;
  }
}

if (typeof window !== "undefined") {
  window.ChatbotNg = ChatbotNg;
}

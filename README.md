# ChatbotNg

Lightweight, zero-dependency, framework-independent JavaScript chat widget framework for embedding [Chatbots.ng](https://chatbots.ng) chatbots into any website or web application.

ChatbotNg wraps the existing Chatbots.ng `/embed` application inside a lazy-loaded, Shadow DOM-isolated popup window—reusing authentication, guest sessions, conversation history, AI model selection, and streaming responses without duplicating chatbot engine logic.

## Features

- **Zero runtime dependencies** — pure TypeScript/JavaScript, inline SVGs, scoped CSS.
- **Class-based API** — `new ChatbotNg({ url })` (no global config object).
- **Multiple independent instances** — run multiple chatbots on the same page cleanly.
- **Shadow DOM CSS isolation** — host page styles never break the widget and vice versa.
- **Lazy iframe loading** — `/embed` is not fetched until the visitor opens the chat.
- **Responsive desktop & mobile** — configurable desktop popup; full-screen safe-area layout on mobile.
- **Strict security** — URL API normalization, HTTPS enforcement, strict `postMessage` origin + source checks, no credential storage.
- **Future-ready architecture** — designed as the shared core for future thin framework adapters.

---

## Installation

### Script Tag (CDN / Standalone Browser)

```html
<script src="https://chatbots.ng/widget/v1/widget.js"></script>
<script>
  const chatbot = new ChatbotNg({
    url: "https://chat.example.com",
    position: "bottom-right",
    theme: "light",
  });
</script>
```

### NPM / Module Usage

```bash
npm install @chatbotsng/widget
```

```js
import { ChatbotNg } from "@chatbotsng/widget";

const chatbot = new ChatbotNg({
  url: "https://chat.example.com",
});
```

Both the global `window.ChatbotNg` browser export and the ESM/CJS module exports use the exact same implementation.

---

## Configuration Options

```js
const chatbot = new ChatbotNg({
  url: "https://chat.example.com", // Required

  position: "bottom-right", // "bottom-right" | "bottom-left"
  hideLauncher: false, // Set true when using your own custom trigger button
  ariaLabel: "chat",

  appearance: {
    theme: "light", // "light" | "dark" | "system"
    primaryColor: "#6D45E8", // Hex, rgb/rgba, or hsl/hsla
    iconColor: "#FFFFFF", // Optional; auto-calculated for contrast if omitted
    launcherIcon: "chat", // "chat" | "message" | "sparkle" | "support" | "help"
    size: "medium", // "small" (48px) | "medium" (56px) | "large" (64px)
    badge: false, // false | true (dot) | number (count up to 99+)
    zIndex: 2147483640,
    offset: { x: 20, y: 20 },
  },

  popup: {
    width: 400,
    height: 620,
    mobileFullScreen: true,
    mobileBreakpoint: 640,
    title: "Chat",
    subtitle: "",
    showHeader: true,
    borderRadius: 16,
  },

  behavior: {
    autoOpen: false,
    showGreeting: true,
    greetingMessage: "Hi there! How can we help you today?",
    rememberState: true, // Persists open/closed boolean only (never credentials)
    lazyLoad: true, // Loads iframe only on first open
    closeOnEscape: true,
  },
});
```

Top-level `theme: "light" | "dark" | "system"` is also accepted as a shorthand for `appearance.theme`.

---

## Instance Methods

```js
chatbot.open(); // Opens popup (loads iframe on first open)
chatbot.close(); // Closes popup
chatbot.toggle(); // Toggles open/closed state
chatbot.update({ position: "bottom-left" }); // Live configuration update
chatbot.destroy(); // Removes DOM, listeners, iframe, and scroll locks
```

Read-only properties:

- `chatbot.id` — instance identifier
- `chatbot.embedUrl` — normalized `/embed` URL
- `chatbot.isOpen` — current open/closed state
- `chatbot.isReady` — whether iframe has loaded or signaled ready
- `chatbot.isDestroyed` — whether `destroy()` has been called
- `chatbot.config` — immutable snapshot of the resolved configuration

---

## Events

Events are strictly instance-scoped and automatically cleared when `destroy()` is called.

```js
const onOpen = () => console.log("Chat opened");

chatbot.on("open", onOpen);
chatbot.on("close", () => console.log("Chat closed"));
chatbot.on("ready", () => console.log("Chatbot is ready"));
chatbot.on("error", (error) => console.error(error));

// Unsubscribe a specific listener
chatbot.off("open", onOpen);
```

Additional supported lifecycle/bridge events:

- `"conversation:started"` — `{ conversationId?: string }`
- `"unread"` — `{ count: number }`
- `"loading"` — `{ loading: boolean }`
- `"resize"` — `{ width?: number; height?: number }`
- `"update"` — `ResolvedConfig`
- `"destroy"` — fired immediately before listeners are cleared

---

## Multiple Independent Instances

```js
const salesChat = new ChatbotNg({
  url: "https://sales.example.com",
  position: "bottom-right",
  appearance: { primaryColor: "#6D45E8", launcherIcon: "sparkle" },
});

const supportChat = new ChatbotNg({
  url: "https://support.example.com",
  position: "bottom-left",
  appearance: { primaryColor: "#0EA5E9", launcherIcon: "support" },
});

// Destroying one instance never affects the other
salesChat.destroy();
```

---

## Custom Launcher Buttons

Set `hideLauncher: true` and control the widget programmatically:

```js
const chatbot = new ChatbotNg({
  url: "https://chat.example.com",
  hideLauncher: true,
});

document.querySelector("#help-btn").addEventListener("click", () => {
  chatbot.toggle();
});
```

See [examples/custom-launcher/index.html](./examples/custom-launcher/index.html).

---

## URL Requirements & Normalization

Pass the chatbot's public URL—do not pass a separate chatbot ID. ChatbotNg uses the standard `URL` API to safely append `/embed`:

| Input | Generated iframe URL |
| --- | --- |
| `https://chat.example.com` | `https://chat.example.com/embed` |
| `https://chat.example.com/` | `https://chat.example.com/embed` |
| `https://chat.example.com/custom` | `https://chat.example.com/custom/embed` |
| `https://chat.example.com/embed` | `https://chat.example.com/embed` |
| `https://chat.example.com?ref=home` | `https://chat.example.com/embed?ref=home` |

- HTTPS is required for all non-loopback hosts.
- HTTP is permitted only for `localhost`, `127.0.0.1`, and `[::1]` during local development.
- Unsafe schemes (`javascript:`, `data:`, `vbscript:`, `file:`, `ftp:`) and embedded credentials (`user:pass@host`) are rejected.

---

## Mobile Behaviour

When the viewport width is at or below `popup.mobileBreakpoint` (default `640px`) and `popup.mobileFullScreen` is `true`:

- The popup expands to fill the available viewport (`100dvh` with `100vh` fallback).
- Safe-area insets (`env(safe-area-inset-*)`) are applied automatically.
- Background scrolling on the host page is locked while open (reference-counted across instances) and restored on close or destroy.

---

## Security Considerations

- **No private API keys** — ChatbotNg only takes a public URL.
- **No credential storage** — `localStorage` is used strictly for the non-sensitive UI open/closed boolean when `behavior.rememberState` is enabled. Auth and guest sessions remain isolated inside the Chatbots.ng `/embed` origin.
- **Iframe sandboxing** — uses `sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"` so Chatbots.ng's OAuth/login popup works without compromising host page isolation.
- **Origin-verified `postMessage`** — inbound messages must match `event.origin`, `event.source === iframe.contentWindow`, `{ source: "chatbotng", version: 1 }`, and a strict allowlist of message types. Outbound messages always specify the exact `targetOrigin` (never `"*"`).
- **Color validation** — `primaryColor` and `iconColor` are strictly validated against safe CSS color formats to prevent CSS injection.

---

## Planned Future Integrations

All future official integrations will be thin adapters reusing this exact core class, URL convention, configuration schema, event system, and `postMessage` protocol:

| Platform | Package | Status |
| --- | --- | --- |
| Vanilla JavaScript / HTML | `chatbots.ng/widget/v1/widget.js` | Available (v1.0) |
| React | `@chatbotng/react` | Planned |
| WordPress | Official WordPress plugin | Planned |
| Vue | `@chatbotng/vue` | Planned |
| Angular | `@chatbotng/angular` | Planned |
| React Native | `@chatbotng/react-native` (WebView) | Planned |

---

## Browser Compatibility

Supports all modern evergreen browsers with Shadow DOM v1, ES2020, `URL`, `matchMedia`, and `postMessage` support:

- Chrome / Edge 88+
- Firefox 84+
- Safari 14+ (iOS & macOS)

---

## Troubleshooting

- **Widget doesn't render:** Verify `url` uses `https://` (or `http://localhost` during development) and check the browser console for validation errors.
- **Iframe shows "Embedding is disabled" or refuses to connect:** Confirm iframe embedding is enabled in your Chatbots.ng admin panel (`/admin/config/embed`), which sets `Content-Security-Policy: frame-ancestors *` on `/embed`.
- **Popup sign-in blocked:** Ensure the browser allows popups for the embedded origin; the widget already includes `allow-popups allow-popups-to-escape-sandbox`.
- **Styles look different from the host page:** This is intentional—Shadow DOM isolates the launcher and popup chrome from host CSS frameworks (Bootstrap, Tailwind, etc.).

---

## Development

```bash
npm run typecheck   # TypeScript 7 strict check
npm run build       # Build dist/widget.js, widget.esm.js, widget.cjs, and .d.ts
npm run test:unit   # Run unit tests (Node built-in test runner)
npm run test:e2e    # Run real headless Chrome browser E2E tests
npm test            # Run all unit + E2E tests
```

# ChatbotNg Widget — AI Coding Agent Development Guidelines

> Primary engineering reference for `@chatbotsng/widget`. Read in full before modifying any file.
> When a task-specific file in `instructions/` is more specific than this guide, the fragment takes precedence. When docs disagree with actual code, investigate and report the discrepancy.

---

## 1. Project Overview

**ChatbotNg** (`@chatbotsng/widget`) is a lightweight, zero-runtime-dependency, framework-independent JavaScript/TypeScript chat widget framework for embedding Chatbots.ng chatbots on any website.

- **Role:** Presentation & integration shell (floating launcher, popup window, lazy iframe, configuration, lifecycle, origin-verified `postMessage` bridge).
- **Backend/Embed App:** Reuses the existing Chatbots.ng Go + React app in `../app/` (served at `/embed` and `/embed/*`).
- **Repository:** `https://github.com/chatbotsng/widget`
- **Homepage:** `https://chatbots.ng`
- **License:** MIT
- **Build Toolchain:** TypeScript 7 (`tsc`) + webpack 5 (`asset/source` for CSS strings, Terser minification built into webpack production mode).
- **Runtime Dependencies:** **None** (strict rule).
- **Testing:** Node.js built-in test runner (`node:test`, `node:assert/strict`) + real Google Chrome driven over Chrome DevTools Protocol (CDP) via Node native `WebSocket`.

---

## 2. Repository Layout

```text
widget/
├── src/
│   ├── core/
│   │   ├── ChatbotNg.ts        # Main public class orchestrating everything
│   │   ├── config.ts           # DEFAULT_CONFIG, resolveConfig, mergeConfig, cloneConfig
│   │   ├── events.ts           # Instance-scoped typed EventEmitter
│   │   ├── lifecycle.ts        # Lifecycle state guard + LIFO cleanup registry
│   │   └── types.ts            # Public TypeScript contract & bridge constants
│   ├── launcher/
│   │   ├── launcher.ts         # Floating button, badge, dismissible greeting bubble
│   │   ├── launcher.css        # Shadow DOM styles for :host, .cb-root, launcher, badge, greeting
│   │   └── icons.ts            # DOM-built inline SVG icon factory (Trusted-Types safe)
│   ├── popup/
│   │   ├── popup.ts            # Popup dialog chrome, header, loading & error/retry overlays
│   │   └── popup.css           # Shadow DOM styles for desktop popup & mobile full-screen layout
│   ├── iframe/
│   │   ├── iframe.ts           # Lazy iframe creation, sandbox/allow attrs, reload, destroy
│   │   └── communication.ts    # parseBridgeMessage (pure) & IframeBridge (origin/source checked)
│   ├── utils/
│   │   ├── url.ts              # buildEmbedUrl & isLoopbackHostname (standard URL API)
│   │   ├── color.ts            # CSS color validation & contrast color calculation
│   │   ├── dom.ts              # createElement, ref-counted mobile body scroll lock, onDomReady, theme
│   │   ├── storage.ts          # Non-sensitive UI state persistence (localStorage safe wrapper)
│   │   └── id.ts               # FNV-1a hash, instance ID, storage key builders
│   ├── css.d.ts                # Module declaration for `*.css` string imports (excluded from dist/)
│   └── index.ts                # Public exports + window.ChatbotNg assignment
├── packages/                   # Reserved placeholders only (do not implement without request)
│   ├── react/README.md
│   ├── vue/README.md
│   └── angular/README.md
├── examples/
│   ├── index.html              # Index linking all examples
│   ├── basic-html/index.html   # Full API demo + event log
│   ├── custom-launcher/index.html
│   ├── multiple-instances/index.html
│   └── mock-embed.html         # Local mock /embed page for offline bridge testing
├── scripts/
│   └── build.mjs               # Multi-format build script (tsc + webpack IIFE/ESM/CJS + gzip report)
├── tests/
│   ├── unit/
│   │   ├── url.test.mjs        # buildEmbedUrl tests against dist/widget.esm.js
│   │   └── core.test.mjs       # Config, EventEmitter, parseBridgeMessage tests
│   └── e2e/
│       └── browser.test.mjs    # Headless Chrome CDP E2E test suite
├── dist/                       # Generated build artifacts (do not edit manually)
│   ├── widget.js               # Standalone CDN IIFE bundle (sets window.ChatbotNg directly)
│   ├── widget.esm.js           # ES Module bundle (named + default exports)
│   ├── widget.cjs              # CommonJS bundle
│   ├── *.map                   # Source maps
│   └── **/*.d.ts               # Public TypeScript declarations
├── package.json
├── tsconfig.json               # Strict TS 7 config (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`)
├── tsconfig.build.json         # Declaration-only emit config into dist/
├── webpack.config.js           # Browser IIFE webpack config reference
└── README.md                   # Public developer documentation
```

---

## 3. Public API Contract

### Initialization

```html
<script src="https://chatbots.ng/widget/v1/widget.js"></script>
<script>
  const chatbot = new ChatbotNg({
    url: "https://chat.example.com",
    position: "bottom-right",
    theme: "light", // Shorthand for appearance.theme
  });
</script>
```

```ts
import { ChatbotNg } from "@chatbotsng/widget";
const chatbot = new ChatbotNg({ url: "https://chat.example.com" });
```

### Instance Methods & Getters

| Member | Behavior |
| --- | --- |
| `open(): this` | Opens popup, lazily mounts iframe on first open, locks scroll on mobile, sends `host:open`, emits `"open"`. No-op if destroyed or already open. |
| `close(): this` | Closes popup, keeps launcher visible, unlocks mobile scroll, sends `host:close`, emits `"close"`. No-op if destroyed or already closed. |
| `toggle(): this` | Calls `close()` if open, else `open()`. |
| `update(options): this` | Merges validated partial options, updates CSS variables/DOM/iframe/listeners cleanly, sends `host:update` (and `host:theme` if theme changed), emits `"update"`. |
| `destroy(): void` | Emits `"destroy"`, cancels pending DOM-ready hook, unlocks body scroll, runs LIFO cleanups, destroys bridge/iframe/launcher/popup, removes shadow host, clears listeners. |
| `on(event, handler): this` | Subscribes instance-specific listener (no-op if destroyed). |
| `off(event, handler?): this` | Removes specific listener (or all listeners for `event` when omitted). |
| `id`, `embedUrl`, `isOpen`, `isReady`, `isDestroyed`, `config` | Read-only getters (`config` returns a deep clone). |

### Events

`open`, `close`, `ready`, `error`, `conversation:started`, `unread`, `loading`, `resize`, `update`, `destroy`.

---

## 4. TypeScript & Coding Conventions

- Strict mode is mandatory (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `isolatedModules`).
- Use `import type { ... }` for type-only imports.
- Prefer pure, DOM-free helper modules (`url.ts`, `color.ts`, `config.ts`, `events.ts`, `parseBridgeMessage`) so Node unit tests can import and verify logic cleanly.
- Never use `innerHTML` for dynamic text or untrusted SVG/HTML — use `createElement`, `textContent`, and `createElementNS`.
- Clean up every DOM event listener, `matchMedia` listener, `resize` listener, and body scroll lock in `Lifecycle` or component `destroy()`.
- Prefix Shadow DOM CSS classes with `cb-` and CSS custom properties with `--cb-`.
- Respect `prefers-reduced-motion: reduce`.
- Keep inline comments focused on *why* (security invariants, browser quirks, `/embed` popup requirements).

---

## 5. Build Pipeline & Artifacts

`scripts/build.mjs` runs:
1. Compiles `src/**/*.ts` to `.build/` using TypeScript 7 (`tsc`).
2. Copies and lightly compacts `src/launcher/launcher.css` and `src/popup/popup.css` into `.build/`.
3. Emits public `.d.ts` declarations to `dist/` (and strips internal `css.d.ts*`).
4. Runs webpack 5 in production mode (with `fullySpecified: false` for `.js` extensionless ESM imports and `asset/source` for `.css`) to emit:
   - `dist/widget.js` — standalone IIFE (`window.ChatbotNg = ChatbotNg` directly, NOT a namespace wrapper).
   - `dist/widget.esm.js` — native ES module (named + default exports).
   - `dist/widget.cjs` — CommonJS2 module.
5. Deletes `.build/` and prints raw + gzipped bundle sizes.

**Baseline v1.0.0 sizes:** `widget.js` ~44.1 kB (~11.5 kB gzip). Keep future changes lightweight and justify any significant size increase.

---

## 6. Package & Release Commands

```bash
npm run typecheck         # tsc --noEmit
npm run build             # typecheck + build dist/* + print gzip sizes
npm run test:unit         # Node built-in unit tests
npm run test:e2e          # Real headless Chrome CDP E2E tests
npm test                  # unit + e2e
npm run pack              # build + npm pack dry artifact
```

Release scripts (require **explicit user authorization** before running):
- `prerelease:alpha`, `prerelease:beta`, `patch`, `minor`, `major`
- `publish:alpha`, `publish:beta`, `publish:latest` (uses `--access public` for `@chatbotsng/widget`)

---

## 7. Integration with `../app/` (Chatbots.ng)

- `../app/internal/server/routes.go` serves `/embed` and `/embed/*` via `handlers.EmbedPage`.
- `../app/internal/app/handlers/embed_page.go` sets `Content-Security-Policy: frame-ancestors *` when `EMBED_ENABLED` is true, or `frame-ancestors 'none'` + `X-Frame-Options: DENY` when false, plus `Cache-Control: no-store`.
- `../app/frontend/src/pages/embed/Embed.tsx` handles guest sessions (`X-Guest-Session` in iframe `localStorage` + cookie fallback), email/password & Google OAuth popup sign-in (`/embed/auth/complete` → `window.opener.postMessage` → Bearer token in iframe `localStorage`), history, model selection, and streaming.
- `../app/` currently has **no** parent↔iframe `postMessage` emitter; ChatbotNg's `ready` event therefore fires on iframe `load` as well as on future validated `postMessage` `"ready"` messages (deduplicated per load).
- Local dev instance (when running): `http://127.0.0.1:40463` (referenced in `examples/`). Always use HTTPS in production docs/snippets.

---

## 8. Long-Term Multi-Platform Vision

All planned official integrations (`@chatbotng/react`, WordPress plugin, `@chatbotng/vue`, `@chatbotng/angular`, `@chatbotng/react-native`) MUST be thin adapters reusing this core class, config contract, URL convention, event system, and `postMessage` protocol. See `instructions/adapters.md`.

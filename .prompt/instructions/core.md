# Core API, Config, Events & Lifecycle Instructions

Use this guide when editing `src/core/*`, `src/index.ts`, or `src/utils/id.ts` / `src/utils/storage.ts`.

## 1. Class-Based Public API

- Primary API MUST stay `new ChatbotNg(options)`.
- Do NOT introduce global config objects (`window.ChatbotNgConfig`).
- Keep `window.ChatbotNg` assigned directly to the class (NOT a webpack module namespace object). In `scripts/build.mjs`, the IIFE build must NOT set `output.library` to a wrapper namespace.
- Keep named export `export { ChatbotNg }` and default export `export default ChatbotNg` pointing to the exact same class.
- Keep constructor validation synchronous so misconfiguration (missing/invalid/non-HTTPS URL, invalid option enum, unsafe color) fails fast with a clear `ChatbotNg: ...` error message.

## 2. Configuration Rules (`src/core/config.ts`)

- Support backward-compatible config evolution: new options MUST be optional with sensible defaults in `DEFAULT_CONFIG`.
- Keep top-level `theme` working as a shorthand alias for `appearance.theme` (with `appearance.theme` taking precedence when both are provided).
- Always return fresh cloned objects from `resolveConfig()`, `mergeConfig()`, and `cloneConfig()`. Mutating the caller's input object or `chatbot.config` MUST NOT mutate internal state.
- Validate every bounded or enum option:
  - `position`: `"bottom-right" | "bottom-left"`
  - `theme`: `"light" | "dark" | "system"`
  - `launcherIcon`: `"chat" | "message" | "sparkle" | "support" | "help"`
  - `size`: `"small" | "medium" | "large"`
  - `primaryColor` / `iconColor`: validated by `isValidCssColor()`
  - Numeric values: clamped with `Number.isFinite` checks (`width`, `height`, `offset`, `borderRadius`, `mobileBreakpoint`, `zIndex`, `badge`).
- When `update({ url })` changes the resolved `embedUrl`, update `bridge.updateOrigin()`, reset `_isReady` and `_readyEmittedForCurrentLoad`, reload the iframe cleanly (if mounted), and show the loading overlay.

## 3. Event System (`src/core/events.ts`)

- Every `ChatbotNg` instance owns its own `new EventEmitter()`. Never share an emitter across instances.
- Always snapshot listeners before dispatch (`Array.from(set)`) so handlers calling `on()`/`off()` during emit are safe.
- Catch exceptions thrown by user listeners inside `emit()` and log via `console.error` so one broken subscriber never breaks widget state transitions.
- Emit `"destroy"` before calling `removeAllListeners()`.
- `on()` after `destroy()` must be a safe no-op; `off()` remains safe to call anytime.

## 4. Lifecycle & Multi-Instance Isolation (`src/core/lifecycle.ts`)

- Guard initialization with `lifecycle.markInitializing()` to prevent duplicate initialization of the same instance.
- Register document/window listeners (`matchMedia`, `resize`, `keydown`) with `lifecycle.addCleanup(...)` so `destroy()` removes every listener in LIFO order.
- When `setupResponsiveListener()` re-runs (e.g., `mobileBreakpoint` changed via `update()`), explicitly remove BOTH the previous `matchMedia` `"change"` listener AND the `window` `"resize"` listener before attaching new ones.
- Every instance gets its own `<div data-chatbotng-host data-chatbotng-id="...">` host element.
- Storage keys are scoped by explicit `id` (when provided) or FNV-1a hash of the normalized `embedUrl`.
- Calling `open()`, `close()`, `toggle()`, `update()`, or `destroy()` on a destroyed instance must be a safe no-op.
- Never share mutable state between instances except the reference-counted scroll lock in `src/utils/dom.ts` (keyed by instance `id`).

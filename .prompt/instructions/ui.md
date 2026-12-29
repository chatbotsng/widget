# Shadow DOM UI, Launcher, Popup & Accessibility Instructions

Use this guide when editing `src/launcher/*`, `src/popup/*`, or `src/utils/dom.ts` / `src/utils/color.ts`.

## 1. CSS Isolation Rules

- Always attach Shadow DOM (`host.attachShadow({ mode: "open" })`) and keep all launcher/popup markup and `<style>` inside the shadow root.
- `:host` starts with `all: initial;` so aggressive host CSS (e.g., `* { color: red !important }`, `button { width: 10px !important }`) cannot leak in.
- Keep the host wrapper fixed with `width: 0; height: 0; overflow: visible; pointer-events: none;` and enable `pointer-events: auto;` only on interactive controls (launcher button, greeting bubble, open popup). Never block clicks on the host page.
- Prefix all classes with `cb-` and CSS custom properties with `--cb-`.
- Expose clean `part="..."` attributes (`root`, `launcher-container`, `launcher`, `badge`, `greeting`, `popup`, `popup-header`, `popup-close`, `popup-body`, `iframe`, `loading`, `error`) so host pages have intentional styling hooks without breaking isolation.
- Never inject global `<style>` tags, CSS resets, external fonts, or icon libraries into `document.head`.

## 2. Icons & DOM Safety

- Build all built-in SVG icons with `document.createElementNS("http://www.w3.org/2000/svg", ...)` via `src/launcher/icons.ts` (no `innerHTML`, Trusted-Types safe).
- Use `textContent` for all configurable strings (`title`, `subtitle`, `greetingMessage`, badge count, error text).

## 3. Floating Launcher Requirements

- Support `bottom-right` (default) and `bottom-left` positions.
- Keep the launcher visible when the popup is closed (and respect `hideLauncher: true` for custom-trigger integrations).
- Size presets: `small` (48px), `medium` (56px), `large` (64px).
- Support notification badge (`true` = dot, positive integer = count capped visually at `99+`).
- Support dismissible greeting bubble (hidden while open or after dismissal).
- Maintain accessible attributes: `type="button"`, `aria-expanded`, `aria-controls`, `aria-haspopup="dialog"`, dynamic `aria-label` (`Open <label>` / `Close <label>`), and visible `:focus-visible` outlines.

## 4. Popup Window & Mobile Full-Screen Requirements

- **Desktop:** Default `400×620`, clamped dynamically with `min(..., calc(100vw - offsetX * 2))` and `min(..., calc(100vh - offsetY - launcherSize - 34px))` so shorter viewports never clip the popup.
- **Header:** Always keep a reliable close/minimize control reachable when `showHeader: true`.
- **Loading & error overlays:** Render above the iframe inside `.cb-popup__body`; hide loading smoothly once iframe loads or emits `"ready"`; provide Retry button on error.
- **Mobile (`<= popup.mobileBreakpoint`, default `640px`, when `mobileFullScreen: true`):**
  - Full-screen (`inset: 0`, `width: 100vw`, `height: 100vh; height: 100dvh;`, `border-radius: 0`).
  - Respect safe-area insets: `env(safe-area-inset-top/right/bottom/left, 0px)`.
  - Hide the floating launcher while mobile full-screen popup is open (`.cb-launcher-wrap--mobile-open`).
  - Lock host scrolling via `lockBodyScroll(instanceId)` and release via `unlockBodyScroll(instanceId)` on close, breakpoint change to desktop, or `destroy()`.
  - Set `aria-modal="true"` only when open in mobile full-screen mode.
- **Reduced motion:** Honor `@media (prefers-reduced-motion: reduce)` by disabling transitions and spinner animation.
- **Theme:** Support `light`, `dark`, and `system` (via `prefers-color-scheme: dark` listener) using `--cb-*` variables.
- **Keyboard:** Close on `Escape` when `behavior.closeOnEscape` is `true` and return focus to the launcher button.

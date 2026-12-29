# Iframe, `/embed` URL & `postMessage` Bridge Instructions

Use this guide when editing `src/utils/url.ts`, `src/iframe/iframe.ts`, `src/iframe/communication.ts`, or integrating with `../app/`.

## 1. Existing Chatbots.ng `/embed` Contract

Before changing URL or iframe logic, inspect `../app/`:
- `../app/internal/server/routes.go` — `/embed` and `/embed/*` routes.
- `../app/internal/app/handlers/embed_page.go` — `Content-Security-Policy: frame-ancestors *` (enabled) or `frame-ancestors 'none'` + `X-Frame-Options: DENY` (disabled), `Cache-Control: no-store`.
- `../app/frontend/src/pages/embed/Embed.tsx` — guest session (`X-Guest-Session` header from iframe `localStorage`), popup auth (`window.open` → `/embed/auth/complete` → `window.opener.postMessage` → Bearer token in iframe `localStorage`), conversation history, model selection, streaming.

Do NOT duplicate any of those responsibilities inside `widget/`.

## 2. URL Normalization (`src/utils/url.ts`)

Always use the native `URL` API (`new URL(...)`), never string concatenation.

Required normalization rules:
| Input | Output `embedUrl` |
| --- | --- |
| `https://chat.example.com` | `https://chat.example.com/embed` |
| `https://chat.example.com/` | `https://chat.example.com/embed` |
| `https://chat.example.com/custom` | `https://chat.example.com/custom/embed` |
| `https://chat.example.com/custom/` | `https://chat.example.com/custom/embed` |
| `https://chat.example.com/embed` | `https://chat.example.com/embed` |
| `https://chat.example.com/custom/embed/` | `https://chat.example.com/custom/embed` |
| `https://chat.example.com?ref=home` | `https://chat.example.com/embed?ref=home` |

Required rejections:
- Non-string, empty, whitespace-only, malformed, or control-character strings.
- Any scheme other than `https:` (or `http:` strictly for `localhost`, `127.0.0.1`, `[::1]`).
- Embedded credentials (`url.username || url.password`).

## 3. Lazy Iframe Lifecycle (`src/iframe/iframe.ts`)

- When `behavior.lazyLoad` is `true` (default), do NOT create or append `<iframe>` until the first `open()` (or `autoOpen: true` / restored open state).
- Keep the required attributes:
  ```html
  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
  allow="clipboard-write; microphone"
  referrerpolicy="strict-origin-when-cross-origin"
  ```
  > **Critical:** Never remove `allow-popups` or `allow-popups-to-escape-sandbox` — Chatbots.ng `/embed` sign-in opens a popup window (`/embed/auth/complete`) that sends the auth token back to the iframe via `window.opener.postMessage`.
- On `destroy()`, remove `load`/`error` listeners, navigate `iframe.src = "about:blank"` inside a `try/catch` to release memory promptly, and remove the element.

## 4. `postMessage` Protocol (`src/iframe/communication.ts`)

Envelope format (versioned):
```ts
{ source: "chatbotng", version: 1, type: string, payload?: object }
```

Inbound allowlist (parsed by pure `parseBridgeMessage()`):
- `"ready"`
- `"open"`
- `"close"`
- `"conversation:started"` (`{ conversationId?: string }`, truncated to 128 chars)
- `"unread"` (`{ count: number | boolean }`, clamped `0..999`)
- `"loading"` (`{ loading: boolean }`)
- `"resize"` (`{ width?: number, height?: number }`, clamped `280..960` × `320..1080`)
- `"error"` (`{ message?: string }`, truncated to 300 chars)

Outbound types (sent via `IframeBridge.send()`):
- `"host:ready"`, `"host:open"`, `"host:close"`, `"host:theme"`, `"host:update"`

Security checks (NEVER relax):
1. Verify `event.origin === this.targetOrigin`.
2. Verify `event.source === this.getTargetWindow()` (prevents host page or sibling iframe spoofing).
3. Verify `source === "chatbotng"` and `version === 1`.
4. Reject non-allowlisted `type` and malformed/non-finite payload values.
5. Always pass exact `this.targetOrigin` as `targetOrigin` in `postMessage()` — NEVER `"*"`.
6. Never execute code, eval strings, or accept arbitrary iframe URLs from messages.
7. Never send private keys or credentials over the bridge.

Note: `../app/` does not yet emit these parent↔iframe messages, so `ChatbotNg` fires `"ready"` on the iframe `load` event as well (deduplicated per load via `_readyEmittedForCurrentLoad`).

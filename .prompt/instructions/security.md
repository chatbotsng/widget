# Security Rules & Known Limitations – ChatbotNg Widget

Read this before touching URL parsing, color validation, DOM creation, storage, iframe attributes, `postMessage`, or dependencies.

## 1. Core Security Rules

1. **HTTPS enforcement:** Reject `http:` for all non-loopback hosts in `buildEmbedUrl()`. Allow `http:` only for `localhost`, `127.0.0.1`, and `[::1]`.
2. **Prevent arbitrary iframe URL injection:** Validate every URL (initial and `update({ url })`) via `buildEmbedUrl()`. Reject `javascript:`, `data:`, `vbscript:`, `file:`, `ftp:`, control chars, and embedded credentials.
3. **Strict `postMessage` verification:** Always verify `event.origin`, `event.source === iframe.contentWindow`, envelope `{ source: "chatbotng", version: 1 }`, type allowlist, and payload types/bounds. Never pass `"*"` as `targetOrigin`.
4. **No CSS injection:** Validate `appearance.primaryColor` and `appearance.iconColor` with `isValidCssColor()` (strict hex/rgb/rgba/hsl/hsla regexes) before writing CSS custom properties.
5. **No XSS / `innerHTML`:** Always build elements via `createElement` / `createElementNS` and assign text via `textContent`.
6. **Zero credential storage:** Host `localStorage` (`chatbotng:state:*`) stores ONLY `{ open: boolean, greetingDismissed?: boolean }`. Never store tokens, emails, names, API keys, or conversation content in the host page's storage.
7. **No private keys:** ChatbotNg accepts only the public chatbot URL. Never add secret/API-key options to the browser widget.
8. **Minimal iframe permissions:** Keep `sandbox` and `allow` limited to what `/embed` actually requires (see `iframe-bridge.md`). Never add `allow-top-navigation` or widen permissions casually.
9. **Supply-chain minimization:** Zero external runtime dependencies. Avoid adding unnecessary `devDependencies`.
10. **Fail-safe error messages:** Surface clear developer errors on invalid config; sanitize iframe/bridge error strings (length-capped, plain `textContent`).

## 2. Known Limitations / Watch Items

| # | Item | Impact | Guidance |
| --- | --- | --- | --- |
| 1 | `http://` is allowed on loopback hosts (`localhost`, `127.0.0.1`, `[::1]`) for local dev | A malicious local server could be framed during dev only | Acceptable standard SDK behavior; never extend exceptions to non-loopback hosts or private IPs. |
| 2 | `host.attachShadow({ mode: "open" })` allows host JS to inspect shadow DOM | Host scripts already have full page authority anyway | Needed for accessibility tools, styling hooks (`::part`), and automated testing. Do not store secrets inside shadow DOM. |
| 3 | `../app/` does not yet emit `postMessage` events to parent | `unread`, `conversation:started`, and remote `resize` are bridge-ready but inactive until `../app/` adds emitters | Do not add speculative polling or mutate `../app/` unrequested. |
| 4 | Popup sign-in inside `/embed` depends on browser popup settings | Blocked popups prevent login until user allows popups | Preserve `allow-popups allow-popups-to-escape-sandbox`; `/embed` already displays a popup-blocked message. |
| 5 | `npm test:e2e` runs against local mock `/embed` over `http://127.0.0.1` | Does not test live HTTPS third-party cookie / cross-origin TLS behavior | Document HTTPS production verification explicitly when testing releases. |

## 3. Security Review Checklist

- [ ] URL validated through `buildEmbedUrl()` (HTTPS enforced for non-loopback).
- [ ] Colors validated through `isValidCssColor()`.
- [ ] No `innerHTML`, `outerHTML`, `document.write`, `eval`, or `new Function`.
- [ ] No tokens, emails, or secrets stored in host storage or logged.
- [ ] `postMessage` checks `event.origin`, `event.source`, `source`, `version`, `type`, and payload bounds.
- [ ] Outbound `postMessage` uses exact `targetOrigin` (never `"*"`).
- [ ] Iframe `sandbox` preserved cleanly (`allow-popups-to-escape-sandbox` intact; no `allow-top-navigation`).
- [ ] No new runtime dependencies added.

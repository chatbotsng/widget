# Future Framework Adapters – Architecture Rules

> **Current Status:** Only the vanilla JavaScript/TypeScript core (`@chatbotsng/widget`, `dist/widget.js`) is implemented in v1.0.
> Do **not** implement the packages below unless explicitly requested by the user.

## 1. Planned Ecosystem

| Platform | Package / Artifact | Status |
| --- | --- | --- |
| Vanilla JS / HTML | `chatbots.ng/widget/v1/widget.js` / `@chatbotsng/widget` | Implemented (v1.0.0) |
| React | `@chatbotng/react` (`packages/react/`) | Planned |
| WordPress | Official WordPress plugin | Planned |
| Vue | `@chatbotng/vue` (`packages/vue/`) | Planned |
| Angular | `@chatbotng/angular` (`packages/angular/`) | Planned |
| React Native | `@chatbotng/react-native` (WebView) | Planned |

## 2. Non-Negotiable Adapter Rule

Every future web integration MUST be a **thin adapter** wrapping `ChatbotNg` from `@chatbotsng/widget`:

- **No duplicate widget implementations.** Do not rebuild launcher CSS, popup chrome, URL normalization, or `postMessage` validation inside framework packages.
- **Shared contract:** Reuse `ChatbotNgOptions`, `ChatbotNgUpdateOptions`, `ChatbotNgEventMap`, `buildEmbedUrl()`, `DEFAULT_CONFIG`, `BRIDGE_SOURCE`, and `BRIDGE_VERSION`.
- **Correct lifecycle mapping:**
  - **React:** Construct in `useEffect`, destroy in cleanup (must survive React 18/19 Strict Mode double-mount cleanly without duplicate hosts), forward prop changes to `update()`.
  - **Vue 3:** Construct in `onMounted`, watch reactive options → `update()`, destroy in `onBeforeUnmount`.
  - **Angular:** Construct in `ngAfterViewInit` (guarded for SSR with browser check), forward `ngOnChanges` → `update()`, destroy in `ngOnDestroy`.
  - **WordPress:** Enqueue the exact standalone `widget.js` script and emit `new ChatbotNg({...})` with properly escaped JSON settings from admin options.
  - **React Native:** Use a native WebView loading the URL returned by the shared `buildEmbedUrl()` convention; reuse the same config concepts and `postMessage` protocol where applicable.
- **Core stays pure:** Never import React, Vue, Angular, WordPress, or React Native APIs/types into `widget/src/`.

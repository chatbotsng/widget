# General Working Rules – ChatbotNg Widget

Apply these rules to every task in `widget/`. Read `../README.md` first for reading order and task routing, then `../guidelines.md`.

## 1. Read Before Writing

1. Read `../README.md`, `../guidelines.md`, and every matching fragment in `instructions/`.
2. Inspect the actual files in `src/` (and `../app/` if the task touches `/embed` URLs, framing headers, popup auth, or `postMessage`).
3. Review relevant reports in `../../.implementation/`.
4. If code and docs disagree, treat actual code as the source of truth for current behavior and report the discrepancy.

## 2. Change Only What the Task Needs

- Keep diffs minimal and focused. Do not rename, reformat, or refactor unrelated modules.
- Do not add runtime dependencies (`dependencies` in `package.json` must remain empty).
- Reuse existing helpers (`buildEmbedUrl`, `isValidCssColor`, `getContrastColor`, `createElement`, `lockBodyScroll`, `EventEmitter`, `Lifecycle`).
- Never hand-edit `dist/`, `.build/`, or `.unit-tmp/`.
- Do not modify `../app/` or `.prompt/` unless explicitly requested.
- Preserve existing user edits in the working tree.

## 3. Follow the Existing Module Boundaries

| Concern | File(s) |
| --- | --- |
| Public exports & `window.ChatbotNg` | `src/index.ts` |
| Main orchestrator class | `src/core/ChatbotNg.ts` |
| Config defaults, validation, merging | `src/core/config.ts` |
| Event emitter | `src/core/events.ts` |
| Lifecycle & cleanup registry | `src/core/lifecycle.ts` |
| Types & bridge constants | `src/core/types.ts` |
| Floating launcher & greeting | `src/launcher/launcher.ts`, `launcher.css`, `icons.ts` |
| Popup chrome, loading & error UI | `src/popup/popup.ts`, `popup.css` |
| Lazy iframe lifecycle & sandbox | `src/iframe/iframe.ts` |
| `postMessage` validation & bridge | `src/iframe/communication.ts` |
| URL normalization | `src/utils/url.ts` |
| CSS color validation & contrast | `src/utils/color.ts` |
| DOM creation & scroll lock | `src/utils/dom.ts` |
| Non-sensitive UI state storage | `src/utils/storage.ts` |
| Instance IDs & storage keys | `src/utils/id.ts` |

## 4. Verify Before Reporting

```bash
npm run typecheck
npm run build
npm run test:unit
npm run test:e2e
```

If a check cannot run (for example Chrome missing or local Chatbots.ng server offline), state that explicitly. Never claim an unexecuted check passed.

## 5. Stop and Ask When

- A change requires a breaking public API, config key, event name, or bridge protocol change.
- A change requires adding any runtime dependency or new devDependency.
- A task touches `../app/` or weakens security invariants (HTTPS, URL validation, sandbox, origin checks).
- Requirements conflict with existing `/embed` behavior.

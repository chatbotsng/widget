# Testing & Verification Instructions – ChatbotNg Widget

Read `general.md` first. "Done" means TypeScript compiles cleanly, production bundles build, unit tests pass, real headless Chrome E2E tests pass, and behavior was actually exercised — not merely inspected.

## 1. Standard Verification Commands

Run from `/home/michael/Desktop/office/bigiverse/chatbots/widget`:

```bash
npm run typecheck   # tsc --noEmit (strict TS 7)
npm run build       # typecheck + emit dist/widget.{js,esm.js,cjs} + .d.ts + gzip sizes
npm run test:unit   # Node built-in test runner: tests/unit/*.test.mjs
npm run test:e2e    # Real headless Google Chrome CDP E2E: tests/e2e/browser.test.mjs
```

Or run both suites together:

```bash
npm test
```

## 2. Test Architecture

| Suite | File | What It Verifies |
| --- | --- | --- |
| Unit — URL | `tests/unit/url.test.mjs` | Imports `buildEmbedUrl` from `dist/widget.esm.js`. Tests normalization, deduplicating `/embed`, query preservation, loopback HTTP allowance, non-loopback HTTP rejection, unsafe schemes, credentials, invalid inputs. |
| Unit — Core | `tests/unit/core.test.mjs` | Compiles pure TS modules via `tsc --ignoreConfig` into `.unit-tmp/` (cleaned up in `after()`). Tests `resolveConfig`, `mergeConfig`, `cloneConfig`, top-level `theme` shorthand, contrast calculation, color/enum rejection, `EventEmitter` isolation/error handling, `parseBridgeMessage` allowlist/bounds/rejection. |
| E2E — Browser | `tests/e2e/browser.test.mjs` | Serves `dist/` + mock `/embed` + aggressive-CSS host page over `127.0.0.1`, launches `/usr/bin/google-chrome` (`--headless=new`) via CDP + Node `WebSocket`. Tests global export, lazy loading, click/Escape open/close, sandbox attributes, `toggle()`/`update()`/invalid config, CSS isolation, strict `postMessage` filtering (valid vs spoofed source/envelope/type), mobile `390×844` full-screen + scroll lock/restore, multiple independent instances + `destroy()`, `hideLauncher: true`, native ESM import + React-style mount/destroy/remount, zero page errors. |

**Important build ordering:** `tests/unit/url.test.mjs` and `tests/e2e/browser.test.mjs` load from `dist/`. Always run `npm run build` before `npm test` after editing `src/`.

## 3. Rules When Adding Tests

- Use only Node.js built-ins (`node:test`, `node:assert/strict`, `node:http`, `WebSocket`). Do NOT add Jest, Vitest, Playwright, or Puppeteer unless explicitly requested.
- Remember TypeScript 7 requires `--ignoreConfig` when passing explicit file paths to `tsc` in a directory containing `tsconfig.json`.
- For mobile viewport E2E tests, always include `<meta name="viewport" content="width=device-width, initial-scale=1.0">` on the host page — otherwise Chrome keeps a `980px` layout viewport and `max-width: 640px` never triggers.
- Measure layout dimensions with `offsetWidth` / `offsetHeight` (or wait past the 260ms transform animation) rather than reading `getBoundingClientRect()` mid-transition.
- Clean up temp dirs, Chrome processes, and HTTP servers in `after()`.

## 4. Live Verification Against Chatbots.ng (`../app/`)

When testing against a live running Chatbots.ng instance (for example `http://127.0.0.1:40463`):
1. Confirm `/embed` returns `200 OK` and `Content-Security-Policy: frame-ancestors *`.
2. Serve `examples/` and `dist/` from a **different origin** (e.g. `http://localhost:<port>`) to verify real cross-origin iframe behavior.
3. Click the launcher and verify `Event: open`, `Event: ready`, zero console errors, zero uncaught exceptions, and that the real `/embed` UI renders (guest profile form, chat, or sign-in wall depending on admin settings).
4. Note any headless Chrome CDP quirks honestly (for example, `deviceScaleFactor: 2` + `mobile: true` may rasterize cross-origin OOPIF screenshots at 2× zoom even when computed iframe dimensions are `390×791`; verify visually in a normal browser when possible).
5. If the live server is offline, report that live verification could not be run — never claim it passed.

## 5. Definition of Done Checklist

- [ ] `npm run typecheck` passes (0 errors).
- [ ] `npm run build` passes and raw + gzip sizes are recorded.
- [ ] `npm run test:unit` passes.
- [ ] `npm run test:e2e` passes (0 page errors).
- [ ] Live `/embed` check executed (or explicitly noted as skipped/offline).
- [ ] `dist/` contains no stray/legacy `.d.ts` files.
- [ ] No runtime dependencies added.
- [ ] `.implementation/YYYY-MM-DD-task-name.md` created and verified.

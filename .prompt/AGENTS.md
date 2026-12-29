# Mandatory Agent Rules – ChatbotNg Widget

**Project:** ChatbotNg (`@chatbotsng/widget`)  
**Repository:** `https://github.com/chatbotsng/widget`  
**Root Path:** `/home/michael/Desktop/office/bigiverse/chatbots/widget`  
**Priority:** Mandatory (overridable only by explicit user instruction)

---

## 1. Core Architectural Mandates

1. **Integration layer, not a chatbot engine.** ChatbotNg wraps the existing Chatbots.ng `/embed` application (`../app/`) in an iframe. Never reimplement authentication, guest sessions, conversation history, AI model selection, or streaming responses inside `widget/`.
2. **Class-based API only.** Primary initialization MUST remain `new ChatbotNg({ url, ... })`. Never replace it with `window.ChatbotNgConfig` or another global config pattern.
3. **Single underlying implementation.** `window.ChatbotNg` (IIFE CDN build), named export `export { ChatbotNg }` (ESM), default export `export default ChatbotNg`, and CJS export MUST all reference the exact same class.
4. **Zero external runtime dependencies.** Never add runtime packages to `dependencies` in `package.json`. Built-in icons use DOM-constructed inline SVGs; styles use scoped CSS inlined via webpack `asset/source`.
5. **Framework independence.** Never depend on React, Vue, Angular, Svelte, jQuery, Bootstrap, Tailwind, or any UI/CSS library in the core package.
6. **Multi-instance safety.** Avoid shared mutable state across instances (only the reference-counted mobile body scroll lock in `src/utils/dom.ts` is shared, keyed strictly by instance ID). Destroying one instance must never affect another.
7. **CSS isolation.** Render launcher and popup inside Shadow DOM (`mode: "open"`). Never inject global CSS resets or global class names into the host page.
8. **Backward compatibility.** Preserve existing config keys, event names, method signatures, and `/embed` URL normalization rules unless a breaking change is explicitly authorized.

## 2. Planning & Documentation Rules

- Never start modifying source code before investigating existing code and producing an implementation plan (see `implementation.md`).
- Never silently skip reading relevant `.prompt/` instructions or `.implementation/` handover reports.
- Always record completed (or interrupted/blocked) work in `.implementation/YYYY-MM-DD-task-name.md` using `.prompt/templates/implementation-report.md`.
- Preserve the **original** implementation plan in the report; do not rewrite it retroactively.
- Identify the developer/agent name and model identifier explicitly (write `Not specified` if unknown — never invent an identity).

## 3. Repository Boundaries & Safety

- Do **not** modify `../app/` unless the user explicitly asks you to.
- Do **not** hand-edit generated outputs: `dist/*`, `.build/*`, `.unit-tmp/*`. Regenerate `dist/` via `npm run build`.
- Do **not** modify `.prompt/` unless the task explicitly requests guideline updates.
- Do **not** revert or overwrite unrelated user changes.
- Do **not** add `devDependencies` without explicit justification (the current toolchain needs only `typescript` and `webpack`).
- Do **not** commit, push, tag, publish to npm, or modify CDN/production infrastructure unless explicitly authorized.
- Stop and ask before deleting or rewriting code you did not create or do not understand.

## 4. Verification & Honesty

- Run `npm run typecheck`, `npm run build`, `npm run test:unit`, and `npm run test:e2e` before reporting completion.
- Report exact command outputs, bundle sizes, and failures.
- Clearly distinguish between automated unit tests, real headless Chrome E2E tests, live-server tests against Chatbots.ng, and static inspection.
- Never claim a test passed if it was skipped or failed.
- Document known limitations (e.g., if the local Chatbots.ng server at `http://127.0.0.1:40463` was offline during verification).

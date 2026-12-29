# ChatbotNg Widget – AI Coding Agent Prompt Library

This directory contains the mandatory engineering instructions, architecture guidelines, coding conventions, security requirements, testing procedures, and reusable templates for developers and AI coding agents working on **ChatbotNg** (`@chatbotsng/widget`, `https://github.com/chatbotsng/widget`).

This README is the entry point to the prompt library. Every coding agent and developer MUST follow these instructions before modifying the codebase.

**Important:** These requirements are mandatory and can only be overridden by explicit user instruction.

---

## 1. Prompt Library Structure

```text
widget/
├── .prompt-template.md                   # Entry template for new task requests
├── .prompt-instruction.md                # Pre-flight & completion checklist
├── .prompt/
│   ├── README.md                         # Entry point, reading order, routing, copy-paste prompt
│   ├── AGENTS.md                         # Mandatory rules governing coding agents
│   ├── guidelines.md                     # Architecture, API contracts, layout, conventions, build
│   ├── implementation.md                 # Implementation planning & report standards
│   ├── instructions/
│   │   ├── general.md                    # Study → plan → implement → verify → report workflow
│   │   ├── core.md                       # Class API, config merging, events, lifecycle, multi-instance
│   │   ├── ui.md                         # Shadow DOM, launcher, popup, CSS isolation, mobile, a11y
│   │   ├── iframe-bridge.md              # /embed URL rules, iframe sandbox, postMessage protocol
│   │   ├── security.md                   # Security rules, validation, origin checks, known limits
│   │   ├── testing.md                    # Unit, headless Chrome E2E, live /embed checks, DoD
│   │   └── adapters.md                   # Rules for future React, Vue, Angular, WP, RN adapters
│   └── templates/
│       └── implementation-report.md      # Reusable task report template
└── .implementation/
    └── YYYY-MM-DD-task-name.md           # Historical implementation reports
```

### File Responsibilities

| File | Responsibility |
| --- | --- |
| `AGENTS.md` | Mandatory non-negotiable rules for coding agents and developers |
| `README.md` | Entry point, mandatory reading order, task routing, conflict resolution |
| `guidelines.md` | Full architecture, public API, build/release pipeline, and coding conventions |
| `implementation.md` | Mandatory implementation planning and completion documentation standards |
| `instructions/general.md` | Concise working checklist (study → change → verify → report) |
| `instructions/core.md` | Core `ChatbotNg` class, config resolution/merging, `EventEmitter`, `Lifecycle` |
| `instructions/ui.md` | Shadow DOM isolation, launcher, inline SVG icons, popup, mobile full-screen, a11y |
| `instructions/iframe-bridge.md` | Chatbots.ng `/embed` contract, URL normalization, iframe attributes, `postMessage` |
| `instructions/security.md` | Security requirements, input validation, threat boundaries, known limitations |
| `instructions/testing.md` | Automated unit + headless Chrome CDP E2E commands and live verification |
| `instructions/adapters.md` | Architectural rules for future thin framework adapters |
| `templates/implementation-report.md` | Reusable report template for `.implementation/` |

---

## 2. Mandatory Reading Order

Before modifying any source file, read in this order:

1. `guidelines.md` — Understand the ChatbotNg architecture, build outputs, and public API.
2. `AGENTS.md` — Understand non-negotiable coding-agent rules.
3. `implementation.md` — Understand planning and documentation requirements.
4. `instructions/general.md` — Understand the study → plan → implement → verify → report loop.
5. Select task-specific instructions from the routing table below.
6. Read `instructions/security.md` before changing URL parsing, CSS/colors, iframe attributes, `postMessage`, storage, or DOM creation.
7. Read `instructions/testing.md` before verifying and before reporting completion.

---

## 3. Select Instructions by Task

| Task | Required Instructions |
| --- | --- |
| Any task | `guidelines.md`, `AGENTS.md`, `implementation.md`, `instructions/general.md` |
| `ChatbotNg` class, config options, defaults, `update()`, events, lifecycle, multi-instance | `instructions/core.md` |
| Launcher, icons, greeting bubble, badge, popup window, theme, mobile full-screen, Shadow DOM CSS | `instructions/ui.md` |
| `/embed` URL builder, iframe attributes/sandbox, `postMessage` bridge, Chatbots.ng `app/` compatibility | `instructions/iframe-bridge.md`, `instructions/security.md` |
| Any security-sensitive change (URL, color, storage, DOM, iframe, messaging, deps) | `instructions/security.md` |
| Planning or building React / Vue / Angular / WordPress / React Native packages | `instructions/adapters.md`, `instructions/core.md`, `instructions/iframe-bridge.md` |
| Build pipeline, `scripts/build.mjs`, `webpack.config.js`, `tsconfig*.json`, `package.json`, NPM publishing | `guidelines.md` (§7–§8), `instructions/testing.md` |
| Verification and final checks | `instructions/testing.md` |

---

## 4. Mandatory Implementation Workflow

1. **Understand** — Restate the task, expected outcome, and scope.
2. **Investigate** — Read relevant `.prompt/` files, existing `widget/src/` modules, relevant `.implementation/` reports, and `../app/` when touching `/embed` contracts.
3. **Clarify** — Ask the user if important requirements are unclear or conflict.
4. **Plan** — Produce a comprehensive implementation plan covering objective, approach, affected files, risks, best practices, trade-offs, testing, and documentation.
5. **Implement** — Make the smallest correct change following existing conventions with zero runtime dependencies.
6. **Test** — Run `npm run typecheck`, `npm run build`, `npm run test:unit`, and `npm run test:e2e` (plus live `/embed` checks when relevant).
7. **Review** — Check diff for regressions, security issues, CSS leaks, bundle bloat, and unintended edits.
8. **Document** — Copy `.prompt/templates/implementation-report.md` into `.implementation/YYYY-MM-DD-task-name.md` and fill it with actual details.
9. **Report** — Summarize changes, files, test/build/bundle-size results, risks, improvements, report path, and completion/deployment status.

---

## 5. Resolve Instruction Conflicts

1. **Explicit user instructions** — Highest authority for requested outcome and scope.
2. **Actual source code** — Source of truth for current behavior (including `../app/` for `/embed` behavior).
3. **Mandatory process & security rules** — `AGENTS.md`, `implementation.md`, `instructions/general.md`, `instructions/security.md`.
4. **Task-specific instructions** — More specific fragment overrides general notes on the same topic.
5. **`guidelines.md`** — Intended architecture and conventions.

If existing code contradicts instructions, report the discrepancy instead of silently guessing or changing unrelated behavior.

---

## 6. Non-Negotiable Engineering Rules

- Zero external runtime dependencies in the browser core (`dist/widget.js`, `dist/widget.esm.js`, `dist/widget.cjs`).
- Keep `new ChatbotNg({ url, ... })` as the primary API — never introduce `window.ChatbotNgConfig` as the primary initialization method.
- Keep `window.ChatbotNg`, ESM `export { ChatbotNg }`, and CJS exports backed by the exact same class implementation.
- Never duplicate Chatbots.ng `/embed` logic (auth, guest sessions, history, model selection, streaming).
- Never modify `../app/` from a widget task unless explicitly authorized by the user.
- Never hand-edit generated files in `dist/` or temporary build directories (`.build/`, `.unit-tmp/`).
- Do not break multi-instance isolation or Shadow DOM CSS isolation.
- Do not store authentication tokens, emails, or personal data in host `localStorage`.
- Do not weaken iframe sandbox, URL HTTPS enforcement, or `postMessage` origin/source checks.
- Do not implement future framework packages (`packages/react`, `packages/vue`, `packages/angular`, WordPress, React Native) unless explicitly requested.
- Do not commit, push, tag, or `npm publish` without explicit user authorization.
- Never report unexecuted tests as passing.

---

## 7. Copy-Paste Instruction Prompt

```text
You are an AI coding agent working in the ChatbotNg widget repository
(/home/michael/Desktop/office/bigiverse/chatbots/widget, package @chatbotsng/widget).

Before inspecting or editing source code:

1. Read .prompt/README.md.
2. Read .prompt/guidelines.md in full.
3. Read .prompt/AGENTS.md and .prompt/implementation.md.
4. Read .prompt/instructions/general.md.
5. Read task-specific files from .prompt/instructions/ matching the task.
6. Read .prompt/instructions/security.md if touching URLs, CSS/colors, DOM, storage, iframe, or postMessage.
7. Read .prompt/instructions/testing.md before verification.
8. Check relevant reports in .implementation/.

MANDATORY WORKFLOW:
- Understand the task and investigate existing code (and ../app/ if touching /embed contracts).
- Ask questions if critical requirements are ambiguous.
- Write a complete implementation plan before editing code.
- Keep zero runtime dependencies, class-based API (`new ChatbotNg({...})`), Shadow DOM isolation, lazy iframe loading, and multi-instance independence.
- Make minimal, scoped changes following existing conventions.
- Run `npm run typecheck`, `npm run build`, `npm run test:unit`, and `npm run test:e2e`.
- Document actual work in .implementation/YYYY-MM-DD-task-name.md using .prompt/templates/implementation-report.md.
- Identify yourself by developer/agent name and model identifier in the report.
- Report honestly: changes, files, tests/bundle sizes, risks, recommendations, report path, and completion status.

Never claim a test passed if it was not executed. Never commit, push, or publish without explicit approval.
```

---

## Final Rule

**Code changes without investigation, an implementation plan, verification, and an implementation report in `.implementation/` are not considered complete.**

# Mandatory Implementation Planning & Documentation Standards

**Project:** ChatbotNg (`@chatbotsng/widget`)  
**Documentation Directory:** `/home/michael/Desktop/office/bigiverse/chatbots/widget/.implementation/`  
**Template:** `.prompt/templates/implementation-report.md`

---

## 1. Implementation Plan (Required Before Coding)

Every task MUST begin with a written implementation plan after investigating the existing codebase. If requirements are ambiguous or conflict with existing code, ask the user before editing.

Every plan MUST include:

1. **Objective** — What needs to be achieved, scope, and explicit exclusions.
2. **Implementation Approach** — Ordered steps and concrete technical changes.
3. **Affected Components** — Exact files in `widget/src/`, `scripts/`, `tests/`, `examples/`, `packages/`, and any `../app/` contract dependencies.
4. **Risks & Mitigations** — Breaking API changes, CSS leaks, bundle bloat, security regressions, iframe/popup auth issues, multi-instance leaks, mobile layout regressions.
5. **Best Practices** — Zero-dependency discipline, strict TypeScript (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`), accessibility, Shadow DOM isolation, origin-verified messaging.
6. **Trade-offs & Alternatives** — Considered approaches and why the chosen design won.
7. **Testing Strategy** — Unit tests, real headless Chrome CDP E2E tests, and live `/embed` checks where applicable.
8. **Documentation Strategy** — Updates to `README.md`, `examples/`, `packages/*/README.md`, and the `.implementation/` report.

## 2. Implementation Report (Required After Coding)

Create one Markdown report per task in:

`/home/michael/Desktop/office/bigiverse/chatbots/widget/.implementation/YYYY-MM-DD-task-name.md`

Use lowercase, hyphen-separated descriptive names (add a suffix if multiple reports share a date/topic). Copy the structure of `.prompt/templates/implementation-report.md` and replace every placeholder with **actual** verified facts.

### Required Contents

1. **Developer / Agent Information** (name, agent/model, date, task name, status).
2. **Task Overview** (requirements, expected outcome, included/excluded scope).
3. **Existing System Investigation** (inspected files in `widget/` and `../app/`, dependencies, limitations).
4. **Original Implementation Plan** (preserved verbatim from before coding).
5. **Work Completed** (actual changes across core, UI, iframe/bridge, build/package, docs/examples).
6. **Files Created and Modified** (table with path, action, reason).
7. **Testing and Verification** (commands, actual results, bundle sizes, manual/live checks, limitations).
8. **Risks Discovered** (impact, mitigation, open/resolved status).
9. **Technical Decisions and Trade-offs** (decision, reason, alternatives, trade-offs).
10. **Recommended Improvements** (essential vs optional).
11. **Outstanding Work and Limitations** (or `None`).
12. **Deployment / Publish / CDN Considerations** (versioning, `dist/` artifacts, npm tags, CSP/HTTPS).
13. **Final Completion Report & Handover Instructions** (so the next coding agent can continue without guessing).

## 3. Interrupted or Blocked Tasks

If a task cannot be finished, still write the report in `.implementation/` documenting completed work, modified files, tests run, exact blocker, risks, and concrete next steps.

**Non-negotiable:** Code without an implementation plan and a matching `.implementation/` report is not complete.

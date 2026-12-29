# Implementation Report Template

> Every coding agent or developer MUST use this template when documenting a completed task in `.implementation/YYYY-MM-DD-task-name.md`. Replace every placeholder with verified facts. Never fabricate test results or identity.

# [Task Name]

## 1. Developer / Agent Information

- **Developer Name:** [Developer name or `Not specified`]
- **AI Agent / Model:** [Agent / model identifier or `Not specified`]
- **Implementation Date:** [YYYY-MM-DD]
- **Task Name:** [Short descriptive task name]
- **Status:** [Completed / Partially Completed / Blocked]

## 2. Task Overview

### Original Requirements

[Summarize what the user requested.]

### Expected Outcome

[Describe the expected final behavior.]

### Scope

- **Included:**
- **Excluded:**

## 3. Existing System Investigation

- **Existing Implementation:** [How `widget/` (and `../app/` if relevant) currently works.]
- **Files Investigated:** [Exact paths inspected.]
- **Dependencies:** [Related modules, `/embed` endpoints, browser APIs, build tools.]
- **Existing Limitations:** [Gaps or quirks discovered.]

## 4. Original Implementation Plan

> Preserve the plan written before coding. Do not rewrite it into a post-hoc summary.

### 4.1 Proposed Changes

[Concrete changes planned.]

### 4.2 Implementation Approach

[Ordered steps.]

### 4.3 Risks and Mitigation

[Potential risks and mitigations.]

### 4.4 Best Practices

[Standards followed (zero deps, Shadow DOM, strict TS, security, a11y).]

### 4.5 Trade-offs

[Alternatives considered and reasons for chosen approach.]

### 4.6 Testing Strategy

[Planned unit, headless Chrome E2E, and live `/embed` checks.]

### 4.7 Documentation Strategy

[Docs, examples, and report updates.]

## 5. Work Completed

### Core & Public API

[Changes made or `Not Applicable`.]

### Launcher, Popup & Shadow DOM UI

[Changes made or `Not Applicable`.]

### Iframe, URL Builder & `postMessage` Bridge

[Changes made or `Not Applicable`.]

### Build, Packaging & Tooling

[Changes made or `Not Applicable`.]

### Examples & Documentation

[Changes made or `Not Applicable`.]

## 6. Files Created and Modified

| File Path | Action | Description |
| --- | --- | --- |
| `[path]` | Created / Modified / Deleted | [What changed and why] |

## 7. Testing and Verification

### Automated Checks & Tests

| Test | Command / Method | Result |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | Passed / Failed / Skipped |
| Build | `npm run build` | Passed / Failed / Skipped |
| Unit tests | `npm run test:unit` | Passed / Failed / Skipped |
| Headless Chrome E2E | `npm run test:e2e` | Passed / Failed / Skipped |

### Bundle Sizes

| Artifact | Raw | Gzip |
| --- | --- | --- |
| `dist/widget.js` | `[size]` | `[size]` |
| `dist/widget.esm.js` | `[size]` | `[size]` |
| `dist/widget.cjs` | `[size]` | `[size]` |

### Manual / Live Verification

[Describe real-browser checks against `../app/` `/embed` or note why skipped.]

### Verification Limitations

[Anything that could not be tested and why.]

## 8. Risks Discovered

| Risk | Impact | Recommended Mitigation | Status |
| --- | --- | --- | --- |
| `[risk]` | `[impact]` | `[mitigation]` | Open / Resolved |

## 9. Technical Decisions and Trade-offs

- **Decision:** [What was decided.]
- **Reason:** [Why.]
- **Alternatives:** [Considered options.]
- **Trade-offs:** [Pros and cons.]

## 10. Recommended Improvements

### Essential Improvements

[Important follow-ups.]

### Optional Enhancements

[Nice-to-have improvements.]

## 11. Outstanding Work and Limitations

- [Incomplete items, known bugs, or external blockers. Write `None` if nothing remains.]

## 12. Deployment / Publish / CDN Considerations

- **Version / Tag:** [e.g. `1.0.0`, `alpha`, `beta`, `latest`]
- **Build Artifacts:** [`dist/widget.js`, `dist/widget.esm.js`, `dist/widget.cjs`, `dist/index.d.ts`]
- **Runtime Dependencies:** [Confirm zero]
- **HTTPS & `/embed` Requirements:** [Notes on `frame-ancestors`, `APP_URL`, HTTPS]
- **Rollback Considerations:** [Versioned CDN path `/widget/v1/`, npm dist-tag rollback]

## 13. Final Completion Report

- **Requirements Completed:** [Summary.]
- **Requirements Outstanding:** [Summary.]
- **Testing Status:** [Actual verification status.]
- **Deployment Readiness:** [Ready / Not Ready / Requires Additional Checks.]
- **Overall Status:** [Completed / Partially Completed / Blocked.]

### Handover Instructions

[Exact context the next developer or coding agent needs to continue cleanly.]

---

**Documentation prepared by:** [Developer / Agent Name]

**Report Date:** [YYYY-MM-DD]

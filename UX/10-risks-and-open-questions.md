# Risks and open questions

This document records what could go wrong, what is still undecided, and the recommended default for each decision.

## 1. Risk register

Likelihood and impact are high, medium, or low.

| ID | Risk | Likelihood | Impact | Mitigation | Trigger to revisit |
|---|---|---|---|---|---|
| R1 | Tool breadth overwhelms the UI | High | High | Schema-driven forms, domain grouping, contextual actions, command palette, curated common actions | Players cannot complete a morning phase without the palette |
| R2 | Round budget makes browsing feel punitive | Medium | High | Batch composer, free observation display, explicit round bar, practice mode | Players routinely run out of rounds before acting |
| R3 | Human sessions are lost on restart | Medium | High | Phase snapshots, resume protocol, explicit lost-turn notice | Resume cannot reproduce the state hash |
| R4 | Human results leak into the AI board | Low | Critical | Board filters by provider and autonomy; tests; hybrid exclusion | Any human record appears in an AI leaderboard test |
| R5 | Engine behavior changes accidentally | Low | Critical | No engine changes; golden and reference checks; parity tests | Any golden hash changes |
| R6 | Server becomes a second benchmark implementation | Medium | High | Server validates and delegates; no scoring logic in server; reuse existing helpers | Duplicate scoring or rules code appears |
| R7 | Astro and web tooling add maintenance burden | Medium | Medium | Astro's documented integrations, shadcn copy-in components, nanostores, pure logic tests | Build or dependency churn exceeds a day per month |
| R8 | UI performance degrades with large farms | Medium | Medium | Projections, memoization, pagination, virtualization | A turn takes over 100 ms to render |
| R9 | Security hole via localhost or browser | Low | Critical | Host/Origin checks, token option, path containment, no shell, CSP | Any negative security test fails |
| R10 | Copilot approval is confusing or bypassed | Medium | High | Explicit proposal diff, server-enforced approval, tests | A call dispatches without an approval event |
| R11 | Human/AI parity drifts | Medium | High | Same dispatcher, same session, parity tests | State hashes differ for identical calls |
| R12 | Practice branching confuses evidence | Medium | Medium | Separate run id, practice badge, unranked card | A practice run appears on a board |
| R13 | Provider keys or seeds leak | Low | Critical | Redaction, public projections, disclosure helpers, tests | Any key or seed in an export |
| R14 | Advisor is perceived as hand-holding | Medium | Low | Off by default, labeled, never executes | Players say the UI decides for them |
| R15 | Resume mid-phase is ambiguous | Medium | Medium | Resume only at phase boundaries; document lost turns | Players expect exact mid-turn resume |
| R16 | Season progress tailing is fragile | Medium | Medium | Journal is append-only and fsynced; tolerate partial lines; rescan | Progress misses attempts |
| R17 | Port conflicts or stale servers | Medium | Low | Clear error, `--port`, PID message | Repeated startup failures |
| R18 | Web build missing in a checkout | Medium | Low | `--api-only`, clear message, build script | First-run confusion |
| R19 | Long human sessions consume memory | Medium | Medium | Bounded history, observation projection, SSE caps | Memory grows across days |
| R20 | Accessibility gaps in forms and tables | Medium | Medium | Native controls, labels, focus management, audit | Keyboard-only test fails |

## 2. Open decisions

Each decision has a recommended default. A decision is closed when it is recorded in an ADR.

### D1: Scored or practice by default for human runs

Options: scored by default, practice by default, ask at creation.

Recommendation: ask at creation with "Scored" preselected for a normal run and "Practice" preselected when the player enables relaxed budgets or hints. Scored runs are the benchmark path; practice is for learning.

### D2: Round budget parity

Options: exact parity, relaxed by default, exact with an opt-in toggle.

Recommendation: exact parity for scored runs; a visible "Relaxed rounds" toggle only in practice.

### D3: Copilot semantics

Options: approve-only, approve-or-edit, fully editable with AI proposal as a starting point.

Recommendation: approve-or-edit. The human can edit arguments, remove calls, or replace the batch.

### D4: Mid-run takeover

Options: not allowed, allowed in practice only, allowed with hybrid labeling.

Recommendation: practice only in the first release. Hybrid labeling if it is later enabled in scored runs, with exclusion from both boards.

### D5: Seed visibility

Options: always visible locally, blind by default, per-session toggle.

Recommendation: visible by default locally, with a blind toggle for comparison play. Public exports always strip the seed.

### D6: Human board inclusion

Options: no human board, local human board, publishable human board.

Recommendation: local human board in the first release; publication later with the existing validity gates.

### D7: UI routing

Options: Astro file-based pages, hash routing, a client router.

Recommendation: Astro file-based pages. Dynamic identities (`runRef`, season, session, job) travel in query parameters parsed by `route-query.ts`, because the data directory is unknown at build time. No second router dependency.

### D8: Styling

Options: plain CSS, CSS modules, Tailwind, CSS-in-JS.

Recommendation: Tailwind CSS v4 with shadcn/ui tokens. This is the supported path for shadcn components and avoids hand-maintained primitive CSS.

### D9: Web testing

Options: pure logic tests only, happy-dom component tests, Playwright e2e.

Recommendation: pure logic tests in the first release; add happy-dom for high-risk forms; Playwright optional in M7.

### D10: Server hosting of AI jobs

Options: in-process, child process, external worker.

Recommendation: child process for AI jobs, in-process for human sessions.

### D11: SSE versus WebSocket

Options: SSE plus POST, WebSocket, polling.

Recommendation: SSE plus POST. Revisit only if interactive latency becomes a problem.

### D12: Tool surface in the UI

Options: curated only, full schema-driven only, curated plus full.

Recommendation: curated common actions plus a full schema-driven browser and raw JSON expert mode.

### D13: Human run identity

Options: participant slug, anonymous local, OS username.

Recommendation: explicit participant slug with `local` as the default. Never use the OS username automatically.

### D14: Practice branching

Options: no branching, branch to a new run, branch in place.

Recommendation: branch to a new run id. Never mutate the original evidence.

### D15: Advisor provider

Options: same provider as the run, separate configured advisor, local only.

Recommendation: same provider configuration by default, with an optional override later.

### D16: Map fidelity

Options: field rectangles only, zones, full grid.

Recommendation: field rectangles plus zone overlays. Do not render the full 1 m grid; it is not useful at dashboard scale.

## 3. Questions for the product owner

1. Should a human run be scored by default, or should the first release treat all human play as practice?
2. Is copilot "approve only" enough, or must the human be able to edit arguments?
3. Should mid-run takeover exist at all in the first release, or is per-run mode selection enough?
4. Should the human board be visible in the dashboard alongside the AI board, or hidden behind a tab?
5. Is a participant name required, or is an anonymous `local` identity acceptable?
6. Should the advisor use the same model as the run, or a separately configured model?
7. Is the field map valuable enough for M5, or can it slip to M6?
8. Do we want Playwright coverage in the first release, or is the manual checklist enough?

## 4. Assumptions

- The operator runs the dashboard on the same machine as the data directory.
- Bun 1.3.14 supports the HTTP, SSE, and bundling features used here. If a Bun API changes, the server falls back to a plain `fetch` handler and `Bun.file`.
- `executeAttempt` can be reused for human sessions with a provider adapter and a small `startPhase` change.
- The existing result-card schema can either accept an optional autonomy field or be wrapped by a human index file without changing sealed AI records.
- The existing archive verification accepts the extra provider-turn rows because they live in SQLite.
- Astro with React islands is acceptable as the web runtime; no Astro adapter for Bun is required because the output is static.
- The two projects may keep different lockfiles (`package-lock.json` for Astro, `bun.lock` for Elysia); both are audited by the security gate.

## 5. Kill criteria

Reconsider the approach if any of these happen:

- A human and AI run with identical calls cannot produce the same state hash after a reasonable fix.
- Human evidence cannot be separated from AI evidence without changing sealed AI schemas.
- The server cannot read run stores concurrently with a writer under WAL in practice.
- Resume cannot reach the last committed state hash.
- The Astro build or island tooling destabilizes the existing check chain for more than a milestone.
- The security review finds a high-severity issue that requires a fundamentally different hosting model.

## 6. Decision log

| Date | Decision | Status | ADR |
|---|---|---|---|
| 2026-12-07 | Local operator dashboard, not hosted multi-user | Proposed | TBD |
| 2026-12-07 | Server lives in the separate `src/_elysia/app` project and imports the benchmark public API | Proposed | TBD |
| 2026-12-07 | SSE plus POST for live transport | Proposed | TBD |
| 2026-12-07 | Human and AI boards are separate | Proposed | TBD |
| 2026-12-07 | Human mode uses a `HumanProvider` over the existing loop | Proposed | TBD |
| 2026-12-07 | No 3D graphics; SVG map and tables | Proposed | TBD |

## 7. Review checklist

Before implementation starts, confirm:

- [ ] The product owner answered the questions in section 3.
- [ ] The autonomy labels and board rules are accepted.
- [ ] The resume boundary (phase) is accepted.
- [ ] The dependency list is accepted.
- [ ] The security model is accepted for a local tool.
- [ ] The milestones fit the available time.

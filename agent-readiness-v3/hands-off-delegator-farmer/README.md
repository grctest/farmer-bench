# Agent readiness review (v3) — the hands-off delegator farmer

This folder audits whether an AI agent can run **one narrow strategy end-to-end**: an absentee-by-design manager whose only edge is calibrated delegation — a foreman, review thresholds, auto-verification and light coaching — through the public tool surface over a full 365-day year. It compares the non-test `lat.md/` knowledge graph and root `README.md` against the **current** shipped code and fixed-seed (`1`) dispatcher probes. No live model provider was used.

This is a genuine re-analysis. The related v2 multi-foreman audit (`agent-readiness-v2/large-crew-multi-foreman-farmer/`) was used only as background; every finding here was re-derived from current source and probes. Several items that were still open in v2 are now fixed and are recorded as such.

## Scope

- **In scope:** four-phase / 365-day clock; delegation quality and performance/reliability readouts; foreman creation via `hire_worker` role and `promote_worker`; autonomy policy (review floor + auto-verify); work-order delegation and `APPROVAL_REQUIRED` spend authority; chore delegation and foreman allowlist; task grading, coaching and warnings; Night fail-closed; owner-unavailable fallback to hired cover with urgency premium; observation/conduct; terminal NAV.
- **Out of scope:** hiring-market depth, skill training, production planning, marketing, the farmer's home life and succession, and model-provider evaluation — except where a delegation decision directly changes them.

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `machinery-labor.md`, `scheduler.md`, `community-welfare.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tools.md`, `simulation.md`, `runner-scripts.md`, `scoring.md`, `validity-evidence.md` and `agent-readiness.md`.
2. Traced all seven stages in the prompt and verified each against the named source files: `worker-performance.ts`, `task-assignments.ts`, `delegation.ts`, `labor.ts`, `labor-performance.ts`, `workforce.ts`, `wellbeing-system.ts`, `observe.ts`, `conduct.ts` and `dispatcher.ts`. Current line numbers and symbols were re-checked; v1/v2 line numbers were not trusted.
3. Drove the public dispatcher with `createRun({ seed: '1' })` → `createSession` → `invokeTool`: orientation and performance readouts; foreman promotion and org chart; autonomy policy (including rejection paths); spend-limit gating and `APPROVAL_REQUIRED`; a critical chore under a foreman; coaching/warning; Night fail-closed for a high review floor and auto-verification for a zero floor; reflection-time reads; a seeded owner-injury state for the urgency premium; and a 365-day horizon advance for NAV. (The workspace 9p mount was intermittently returning EIO, so probes were executed against a local copy whose delegation-relevant symbols and line numbers were verified identical to the workspace source.)

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (fresh)

The delegation tech tree is **genuinely wired end-to-end and settles real state**. A foreman can be created (`hire_worker` role `foreman` or `promote_worker`), the autonomy floor is read by Night settlement and gates critical auto-verification in both directions, a low spend limit returns `APPROVAL_REQUIRED` and a raised limit flips the same order to `OK`, a delegated `proposed` order becomes `queued`, critical unreviewed work fails closed at Night, coaching/warning move a rolling score that now feeds chore work-quality grading, and read-only tools work in reflection. Post-v2 fixes confirmed: reflection reads, `get_delegation_status` location and split payload, morale/risk in performance readouts, calendar-derived onboarding phase, coaching-to-work-quality, undefined-arg hashing, and constant-credit unreviewed work in `delegationQuality`.

What still breaks or misleads **now**: the conduct number the docs call "review discipline" gives a perfect 100 to blind trust that auto-verifies without a single explicit review and drops to 0 after one fail-closed critical task (HD-1); the per-round observation exposes no delegation-quality or configured-autonomy readout (HD-2); coaching eligibility and feedback counts are invisible to the agent (HD-3); `set_autonomy_policy` names `hire_worker` where `promote_worker` is the real enabling tool (HD-4); the documented capability-based dispatch block for an unavailable owner has no implementation (HD-5); and a delegation-only season goes bankrupt around day 129 with no profitability signal from calibration (HD-6). No Critical or High defect was found in this narrow scope.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HD-1 | Medium | NEW (residual of v2 CF-9) | `delegationQualityPct` rewards zero explicit reviews (100 for blind-trust auto-verify) and gives 0 after one fail-closed task; it is an outcome ratio, not review discipline. |
| HD-2 | Medium | NEW | `buildObservation` has no delegation-quality or autonomy readouts; `set_autonomy_policy` is write-only with no read-back. |
| HD-3 | Medium | NEW | `coach_worker` needs a completed task but `get_worker_performance`/observation expose no `tasksCompleted`, coaching/warning counts or reliability score. |
| HD-4 | Low | NEW | `set_autonomy_policy` `FOREMAN_NOT_AUTHORISED` returns `enablingTool: 'hire_worker'` for an already-employed non-foreman; should be `promote_worker`. |
| HD-5 | Low | NEW (doc drift) | `OWNER_CAPABILITY_TOOLS` dispatch blocking claimed in `community-welfare.md` does not exist; the fallback is observation-level guidance only. |
| HD-6 | Info | still-open (external data) | No profitable fixed-seed delegation-only 365-day year; probe goes bankrupt on day 129 and calibration changes no NAV. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — delegation quality, performance/reliability scores, review discipline readouts |
| [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Foreman setup — `hire_worker` roles, `promote_worker`, org chart, state gating |
| [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Autonomy policy — review threshold, `autoVerify`, foreman-only binding, read-back |
| [stage-4-delegation.md](stage-4-delegation.md) | Delegation — proposed→queued, spend authority, `APPROVAL_REQUIRED`, foreman allowlist |
| [stage-5-review.md](stage-5-review.md) | Review — task grading, coaching/warnings, rolling scores, explicit verification |
| [stage-6-failure-modes.md](stage-6-failure-modes.md) | Failure modes — Night fail-closed, auto-verify blind trust, owner-unavailable cover and urgency premium |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day NAV, conduct settlement, calibration economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, current status of related v2 findings, exact fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (none found in this scope).
- **High** — a load-bearing mechanic for this strategy is missing or unread, so the strategy cannot work as designed (none found in this scope).
- **Medium** — a competent agent can still proceed, but the loop is degraded or actively misleading.
- **Low / Info** — robustness, cohesion, discoverability, or evidence caveats.

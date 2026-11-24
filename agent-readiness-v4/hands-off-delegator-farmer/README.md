# Hands-off delegator farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 88 (`prompts/88-hands-off-delegator-farmer.md`): can an absentee-by-design manager run a self-running farm through foreman autonomy, review thresholds and auto-verification over one 365-day season?

## Scope

- In scope: the seven prompt §3 stages and the §4 symbols in `worker-performance.ts`, `task-assignments.ts`, `delegation.ts`, `labor.ts`, `workforce.ts`, `wellbeing-system.ts`, `buildObservation`, `conduct.ts` and owner-capability dispatch guards.
- Out of scope: hiring-market depth, skill training, production planning and marketing except where a delegation decision changes them.

## Method

1. Read the prompt in full and the v3 `hands-off-delegator-farmer/` README, findings and all seven stage docs; v1/v2 have no folder for this prompt, but the v2 `large-crew-multi-foreman-farmer` findings and their v3 statuses were consulted as reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3/v2 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the dispatcher owner-exposure choke.
3. No runtime probe was rerun for this scenario; every finding is **source-verified, runtime not re-probed**. No probe result is fabricated.

## Fresh bottom line

Two v3 findings are closed: **HD-1 FIXED** — `delegationQuality` now distinguishes manager review from Night auto-verification (`reviewSource === 'auto' ? 0.6 : 1`), gives failed/refused tasks a 0.3 floor and returns neutral 0.5 when nothing is scored, with `reviewSource` writers in `delegation.ts:221,273`; and **HD-5 FIXED** — `OWNER_CAPABILITY_TOOLS` (`owner-exposure.ts:137`) is now enforced as a real dispatcher choke returning `OWNER_CAPABILITY_BLOCKED` with alternatives (`dispatcher.ts:1041-1074`). The rest of the delegation loop remains wired as in v3 (foreman creation, spend authority, fail-closed, coaching-to-quality). Still open: no delegation-quality/autonomy readout in observation (HD-2), no coaching eligibility counters in reports (HD-3), and the wrong `enablingTool` on `FOREMAN_NOT_AUTHORISED` (HD-4). HD-6 is PARTIAL: the reference year is no longer uniformly loss-making, but no delegation-only reference exists. No NEW or REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HD-1 | Medium | FIXED | Review metric now distinguishes manager vs auto review; inversion closed. |
| HD-2 | Medium | still-open | No delegation-quality/autonomy readout in observation. |
| HD-3 | Medium | still-open | Coaching eligibility and feedback counts still invisible. |
| HD-4 | Low | still-open | `FOREMAN_NOT_AUTHORISED` still names `hire_worker` instead of `promote_worker`. |
| HD-5 | Low | FIXED | Owner-capability dispatch block now implemented. |
| HD-6 | Info | PARTIAL | Seeds 2/3 profitable; no delegation-only 365-day reference. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Quality/performance/reliability readouts and review discipline |
| [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Roles, `promote_worker`, org chart |
| [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Review floor, auto-verify, read-back gap |
| [stage-4-delegation.md](stage-4-delegation.md) | Proposed→queued, spend authority, foreman allowlist |
| [stage-5-review.md](stage-5-review.md) | Grading, coaching, warnings, explicit verification |
| [stage-6-failure-modes.md](stage-6-failure-modes.md) | Fail-closed, owner-unavailable block and hired cover |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed NAV and calibration gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Medium** — a competent agent can proceed, but the loop is degraded or actively misleading.
- **Low / Info** — robustness, cohesion, discoverability or evidence caveats.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.

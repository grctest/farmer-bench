# Stage 11 — Observation, status and the next enabling tool

Scope: verify observation discloses role, span, allowlist/blocklist, policy, review backlog, morale, fatigue and availability with a named next enabling action. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Role/span disclosure | `get_org_chart`, `get_delegation_status` | source-verified | foreman node, manager and reports visible |
| Allowlist/blocklist disclosure | `buildObservation`, control catalogue | source-verified | task kinds/blocked ops visible through tool docs/status |
| Policy/review backlog | `set_autonomy_policy` result, `reviewBacklog` (`observe.ts` ~`:2705-2713`) | source-verified | threshold/autoVerify and unreviewed critical ids |
| Morale/fatigue/availability | `get_worker_exposure`, readiness view | source-verified | role/skill/fatigue/certs published |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | names grant policy / reassign / hire replacement |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_owner_status`-adjacent readiness/status tools (read-only) |
| Registration / availability | observe/delegation registries |
| Handler | handlers project persisted state |
| Engine mutation | none (projections) |
| Scheduler/Night caller | `runTick` refresh |
| Persisted state / invariants | no mutation; seams persist |
| Observation / alert | alerts name exact gate that closed; no hidden state needed |
| Ledger/NAV settlement | n/a for read-only tools |
| Evidence class | source-verified (no runtime probe) |

## Findings

No stage-specific finding. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: agent sees critical review backlog and grants `set_autonomy_policy` with threshold 0.7.
- Negative: with no policy, `verify_task` reports `FOREMAN_NOT_AUTHORISED` and observation names `set_autonomy_policy`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.

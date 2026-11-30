# Stage 4 — Scheduling, capacity and fatigue

Scope: verify foreman hours are budgeted, skill scales work, fatigue accrues/recovers nightly, and the span cap is enforced. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capacity includes foreman | `capacityResourcesForState` (`scheduler/capacity.ts`) | source-verified | crew = owner + employed hands |
| Skill scales work | `workerSkillFactor` (`workforce.ts`) | source-verified | applied in settlement |
| Fatigue/recovery | `fatigueGainForHours` (`labor.ts:136-141`), `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`:289`) | source-verified | via private Night pass (FOR-05) |
| Span cap | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:36`) | source-verified | enforced in orgChart/delegation |
| Task binding | `TASK_KIND_SPECS` (`task-assignments.ts:55`), `operatorQualifiedForOperation` | source-verified | allowed tasks bind only |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `start_work_order`, `get_action_capacity` |
| Registration / availability | scheduler registries; no caller-supplied capacity |
| Handler | `tools/registry/scheduler.ts` |
| Engine mutation | work orders bind through capacity and qualification |
| Scheduler/Night caller | `createLaborSystem` Night pass (`labor-system.ts:719`) |
| Persisted state / invariants | fatigue/hours seams reset nightly |
| Observation / alert | capacity/queue disclosed; rest tools enable recovery |
| Ledger/NAV settlement | overtime via catalog multiplier, no cash mint |
| Evidence class | source-verified (no runtime probe) |

## Findings

FOR-05 (Low, private Night helper citation). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: foreman with fatigue 20 binds an allowed chore within span 5.
- Negative: fatigue 90 or 5 reports blocks further binding with a specific code.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FOR-05`. No runtime provider or full suite was run.

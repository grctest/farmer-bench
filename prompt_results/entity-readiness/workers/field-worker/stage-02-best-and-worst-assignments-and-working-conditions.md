# Stage 2 — Best/worst assignments and working conditions

Scope: verify `FIELD_WORK_MIN_SKILL`, instruction clarity, and fatigue formula; flag vague multiplier not budgeted by capacity. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill floor | `FIELD_WORK_MIN_SKILL = 0.5` (`labour-ramp.ts:13`), consumed by scheduler/chores | source-verified | enforced |
| Fatigue formula | `fatigueGainForHours` (`labor.ts:136-141`) = `5×max(0,hours−8)`, clamped | source-verified | matches prompt |
| Vague instructions | `VAGUE_HOURS_MULTIPLIER = 1.5` (`task-assignments.ts:190`, used `:918`) | source-verified | real input to chore hours |
| Capacity gap | `capacityResourcesForState` consumes only 1/1.25 ramp reciprocal (`scheduler/capacity.ts`) | source-verified | 1.5× not budgeted (FW-02) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `assign_task` (`tools/registry/labor.ts`), field chore tools |
| Registration / availability | single entries; skill floor state-derived |
| Handler | `updateWorkerDay` (`labor.ts:144-164`); vague hours at `task-assignments.ts:918` |
| Engine mutation | hours/fatigue persisted |
| Scheduler/Night caller | `capacityResourcesForState` (1/1.25 only) |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | no-show/fatigue disclosed |
| Ledger/NAV settlement | hours feed Night wage accrual |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-02 (Medium). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: precise ramp chore charges 1.25× hours.
- Negative: vague ramp chore charges 1.25×1.5 hours but capacity plan is not visibly short (FW-02).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-02`. No runtime provider or full suite was run.

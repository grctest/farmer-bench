# Task assignment, delegation and observation — flower cutting crew

**Verdict: Partially functional — generic assignment/delegation live, no cut-specific task kind (F-04).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Task kinds | `TASK_KIND_SPECS` (`task-assignments.ts`) | `harvest_support:121`, `forage_cut_check:96`; no flower cut (F-04) | source-verified |
| Standing duty | `setStandingDuty` (`workforce.ts:296`) | accepts `CareTask`, no cut duty | source-verified |
| Delegation | `ORG_OWNER_ID`, `delegateWorkOrder` (`delegation.ts`) | live hierarchy | source-verified |
| Observation | `buildObservation` (`observe.ts`) | cannot surface cut-specific duty/hours (F-04) | source-verified |

## Trace

A crew that cuts is invisible as a cut-specific assignment, so the agent cannot manage hours/prerequisites for cutting through duty tools. F-04 (High).

## How to fix

Add `flower_cut_round` to `TASK_KIND_SPECS` and `setStandingDuty`; expose via `manage_workforce action=roster` and `assign_task`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-04`. No runtime provider or full suite was run.

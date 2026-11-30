# Work execution — solo DIY farmer

**Verdict: Fully functional for technical execution — economics unproven (SOLO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `start_work_order`/`activate_work_order`, `get_action_capacity`, `verify_field`, `manage_*`, `end_phase`, `advance_one_day`, `reflect`, `end_day` | clock + labor registries live | source-verified |
| Capacity | owner-only operator from `capacity.ts:193,368,481` | serviceable fleet + owner hours | source-verified |
| Qualification | `operatorQualifiedForOperation` | live | source-verified |
| Clock | `PHASE_WINDOWS`, `MAX_END_DAY_TRANSITIONS`, `parseSleepRequest` | live guards | source-verified |
| Rounds | no silent day skip, round budgets live | source-verified | source-verified |

## Trace

One-person capacity is neither silently supplemented nor deadlocked; the clock guard chain and round limits prevent silent day skips. No persona profitability claim (SOLO-01).

## How to fix

Add no-hire seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SOLO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.

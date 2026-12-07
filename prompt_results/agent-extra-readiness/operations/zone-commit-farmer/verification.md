# Verification

## Fixed setup
- Seed: 42
- Ruleset: `realism_v1`
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; bash not used).

## What was verified
- Commit loop and ordering: `scheduler/index.ts:1056-1097`.
- C idempotency: `zone-commit.ts:66-96`, `work-orders.ts:1345-1357`.
- D/E companion and its lack of a commit-bit guard: `crop-zone-commit.ts:191-215`.
- Whole-field double-count suppression: `scheduler/index.ts:2393-2399`, `:2463,2483`.
- Composition arithmetic: `zoneFactor` (`zone-commit.ts:43-46`) with `normaliseZoneInput` allowing `Σ ≤ acres` (`work-orders.ts:687-689`).
- Observability: `observe.ts:1371-1409`; `workOrderCoverageView` only at `tools/registry/scheduler.ts:1138`.

## What was not verified
- End-to-end composition equality over a 365-day run.
- Whether any real order uses a headland remainder in a standard opening (the code permits it; scenario data not probed).
- D/E double-apply on an actual replay.

## Search queries used
- `applyFieldOperationCompletion|applyZoneCompletion|applyZoneDECommit` over `src/farmbench`.
- `setResumeConditions|autoResumeDecision|resumeConditionsMet|overdueCancelDue|releaseStaleMachine` over `src/farmbench`.
- Direct reads of `zone-commit.ts`, `crop-zone-commit.ts`, `scheduler/index.ts`.

## Evidence summary
All findings are source-verified with file:line. Composition incompleteness is proven by arithmetic, not by a dispatcher run. Exactly-once for D/E is assessed from the absence of a guard in the source, not from an observed double-apply.

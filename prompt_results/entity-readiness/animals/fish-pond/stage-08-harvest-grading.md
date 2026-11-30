# Stage 8 — Harvest execution and product grading (fish pond, rerun3)

Verified current: harvest requires an active work order, creates an integer `fish` stock lot with persisted grade from pond health; A≥85%/B≥70%/C with 1.1/1.0/0.85 multipliers. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Work order binding | `createFishHarvestWorkOrder` → `createWorkOrder` | source-verified | pass |
| Integer fish lot | `harvestFishPond` creates `productId:'fish'` stock | source-verified | pass |
| Grade thresholds | `fishGrade` (A/B/C from health) + `FISH_GRADE_HEALTH_THRESHOLDS` | source-verified | pass |
| Multipliers | `FISH_GRADE_MULTIPLIER=1.1/1.0/0.85` (+ plural alias) | source-verified | pass (FP-03 naming) |
| Persisted health truth | grade from pond health, not caller label | source-verified | pass |

## Full trace

- **Tool/action:** `create_fish_harvest_work_order`, `harvest_fish_pond`.
- **Handler:** work-order activation prerequisite; grade computed once and carried to lot.
- **Ledger/invariants:** integer stock; rejected/incomplete order rolls back without minting fish.

## Findings / now-fixed

- FP-03 (Low): doc symbol names (`FISH_GRADE_MULTIPLIERS` vs `FISH_GRADE_MULTIPLIER`).
- Now-fixed: no grade label accepted from caller; no work-order bypass.

## Renewal (current source, 2026-11-30)

**Stage 8 — Harvest execution and product grading (fish pond, rerun3)** is **mostly functional** against current source. Live symbols for this path include `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`. Mostly functional: FP-03 is symbol-name drift and a bounded residue seam. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.

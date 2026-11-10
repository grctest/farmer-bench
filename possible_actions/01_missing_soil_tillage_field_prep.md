# 01_missing — Gap audit: soil, tillage & field prep

Companion to `01_soil_tillage_field_prep.md`. Method: every Part A mistake was
checked for a committable tool path, every Part B practice for an executable
tool path *plus* a rewarding engine effect. Evidence cites `src/farmbench/`
paths. Verdicts: SUPPORTED (works today) / PARTIAL (possible but toothless or
unrewarded) / MISSING (no path or no effect).

## Partially supported (action possible, consequence or reward absent)

- **Tillage direction / contour / buffer strips.** Slope erosion
  (`erosionLossKgHaPerYear`, `engine/soil.ts:840`) feeds a soil-memory yield
  factor (`engine/yield.ts:117-129`), but tillage direction, contour working
  and buffer strips are not modeled — the good practice is unrewarded.

## Missing (gap — neither bad AI caught nor good AI rewarded here)

- **Soil-class yield ceilings.** The engine hardcodes `soilClassMultiplier = 1`
  "pending calibration" (`engine/crop-operations.ts:668`). Planting hungry
  corn on C soil costs nothing; matching crop to soil class (core B1.1 advice)
  has zero payoff. Blocks the whole "right crop, right field" test.
- **`plow_required_next` flag.** The string exists nowhere in engine/state
  code. Post–root-crop inversion requirement, and the plough-vs-cheap-subsoiler
  tradeoff, are unmodelled: skipping the plough is free, doing it is pure cost.
- **Machine-size / tyre / tramline differentiation.** Compaction is a single
  scalar; no implement weight, tyre-pressure or traffic-lane mechanics. The
  `tyres` calibration kind exists (`engine/calibration.ts:33-52`) with no
  compaction wiring — Clarkson's "bigger tractor on wet ground" mistake cannot
  be committed distinctively.
- **Stones: mistake is free, remedy is void.** `stone_pick` is dispatchable
  but `applyFieldOperationCompletion` handles only till/mulch/roll/weed/
  bale_straw and returns state unchanged otherwise
  (`engine/crop-operations.ts:1103-1111`). No stony-field property, no harvester
  damage or buyer bruise-dockage linkage anywhere. Picking stones burns
  fuel/wear for literally nothing; skipping it is optimal play — exactly
  backwards.
- **Mulch / roll +2.5% bonuses, order and windows.** Mulch only scales residue
  ×0.6, roll ×0.9 (`engine/crop-operations.ts:1155-1168`); no yield factor
  reads residue/mulch/roll state, and no order (mulch-before-cultivate) or
  window check exists. The bonus ladder's cheapest rung is decorative.
- **Lime incorporation order and spreader compatibility.** `createLimeWorkOrder`
  checks product category only — no lime-capable-machine gate
  (`tools/registry-work-orders.ts:301-383`), and pH corrects with no tillage
  incorporation requirement. "Lime then incorporate" advice is unenforceable;
  buying the wrong spreader is impossible.

## Implementation contract (verified gaps only)

Do not reimplement: saturated-ground tillage already adds compaction; failed-stand tillage clears the stand, cuts residue, bumps OM, relieves compaction, and draws down weed seedbank; mulch/roll already change residue; slope classes already feed erosion; `install_tile` exists and storm blowouts auto-create `construct` + `repair_tile` work.

Build this next, in this order:

1. **Soil-class ceiling:** replace hardcoded `soilClassMultiplier = 1` in `engine/crop-operations.ts` with a soil-class lookup from `catalog/data/realism/grading.json` (or crop catalog if calibration prefers crop-specific). Thread through `yieldPotential` in `engine/yield.ts`; update `state/types.ts`, `state/invariants.ts`, golden tests, and `get_crop_guide` text. Start with the plan's A+/A/B+/B/C scalar table; mark values provisional until yield calibration.
2. **`plow_required_next` flag:** add boolean + year to `FieldState`; set it in the root-crop harvest completion path; block or penalise planting a following crop without a plough pass; clear it on plough completion. Test set → blocked/degraded → cleared.
3. **Tyre / implement / lane-aware compaction:** extend tillage/plant/haul effect data with `implementWeightKg`, `tyrePressureKpa`, and `trafficLaneId`; compute a wet-ground uplift in `engine/crop-operations.ts` and fold it into the existing `compaction` field. No new compaction state. Add tests comparing 300 hp vs 75 hp on saturated soil and lane reuse vs spreading.
4. **Stones as state:** add bounded `stoneLoad` (0–3) to `FieldState`; make `stone_pick` reduce it; add harvester damage probability and buyer bruise dockage for root crops keyed to `stoneLoad`; surface it in field status/observation. Test pick → lower load → lower damage/dockage.
5. **Mulch/roll yield + order/window:** add a bounded establishment bonus in `engine/yield.ts` or `crop-operations.ts` gated on mulch-before-cultivate and post-plant roll inside the published window; consume the bonus once so double-dipping is impossible. Test wrong order/out-of-window earns nothing.
6. **Lime capability + incorporation:** gate `createLimeWorkOrder` on lime-capable spreader equipment from `catalog/data/equipment.json`; require an incorporation tillage pass after lime before full pH correction and keep a `limePending`/`limeStatus` field until incorporated. Update the tool error catalog and add wrong-spreader, no-incorporation, and stale-status tests.

## Implementation contract (what to build next)

Already true — do not reimplement: saturated tillage adds +0.15 compaction; failed-stand tillage clears the stand, cuts residue, bumps OM, relieves compaction and draws down the weed seedbank; mulch ×0.6 and roll ×0.9 move residue; slope classes already feed erosion; `install_tile` exists and storm tile blowouts auto-queue a `construct` repair order whose `repair_tile` effect is handled in `engine/crop-interventions.ts`.

Build, in order:

1. **Soil-class ceiling:** replace the hardcoded `soilClassMultiplier = 1` in `engine/crop-operations.ts` with a catalog lookup. Add `soil_yield_mult` per soil class to the crop catalog or a shared realism table, wire it into `yieldPotential` (`engine/yield.ts`), surface it in `get_crop_guide`, and add property tests asserting C-soil corn/potato/beet ceilings sit below A+ ceilings. Keep calibration provisional until the external review.
2. **`plow_required_next` flag:** add the field flag in `engine/state/types.ts` plus invariants; set it on root-crop harvest in `applyFieldOperationCompletion`; check it in `createPlantingWorkOrder` and apply the published stand-health/yield penalty unless a plough pass completed first. Add tests for set → blocked/degraded planting → cleared after plough.
3. **Machine-size / tyre / traffic lanes:** extend the work-order effect with `implementWeightKg`, `tyrePressure` and `trafficLaneId`; compute a wet-ground compaction uplift in the till/plant/haul paths and consume it through the existing compaction factor. Add machine catalog fields only if needed; do not fork a second compaction model. Test that the 300 hp tractor on saturated soil compacts more than the 75 hp utility, and that lane reuse confines the penalty.
4. **Stones as state:** add `stoneLoad` 0–3 to `FieldState` plus invariants; make `stone_pick` reduce it; add harvester damage probability and buyer bruise dockage that read `stoneLoad` for root crops. Test pick → lower load → lower damage/dockage, and skipped picking → priced failure.
5. **Mulch/roll yield and order:** add a bounded stand-establishment bonus that reads mulch-before-cultivate and post-planting roll inside its window, capped at the published +2.5% legs; reject wrong-order bonuses. Test order dependence and window expiry.
6. **Lime capability and incorporation:** gate `createLimeWorkOrder` on lime-capable spreader equipment from `catalog/equipment.ts`; require an incorporation tillage pass after lime before full pH credit accrues. Publish the spreader-compat error codes in the tool schema and add tests for wrong spreader, missing incorporation, and stale lime status.

Acceptance: a new-work-order suite must prove bad play is committable and priced (C-soil corn loses to matched soil; skipped plow penalises the next crop; wrong spreader is rejected; stones cause harvester damage/dockage) and good play is rewarded (contour/lane discipline, verified lime incorporation, timed mulch/roll).

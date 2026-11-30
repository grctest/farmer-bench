# Stage 2 — Apiary siting and housing (honey bees, rerun3)

Verified current: drift 0.1/health loss 5, move stress −3/−1, water gating and near-bloom 1.15 depend on persisted landscape/bloom; siting risk is disclosed after placement, not pre-establishment. Verdict: mostly functional (HB-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Drift / health loss | `bees.ts#updateColony` drift paths | source-verified | pass |
| Move stress | `bees.ts#hiveMoveStress` (−3 unplanned, −1 daylight) | source-verified | pass |
| Water need | `bees.ts#consumeColonyWater` | source-verified | pass |
| Bloom factor | `bees.ts#apiaryBloomActive`, `apiaryPlacementFactor` (1.15) | source-verified | pass |
| Pre-establishment brief | absent | source-verified | HB-04 |

## Full trace

- **Tool/action:** `manage_bees action:establish/plan_move`; stand-plan/spray tools.
- **Handler:** persists placement/landscape; risk derived from persisted landscape, not caller label.
- **Night:** `updateColony` applies drift/move/water effects to health/population.
- **Observation:** `apiaryAlerts` publishes siting hazard after placement.

## Findings / now-fixed

- HB-04 (Medium): no single pre-establishment siting brief.
- Now-fixed: siting is persisted and consequential; no caller geography label accepted by risk.

## Renewal (current source, 2026-11-30)

**Stage 2 — Apiary siting and housing (honey bees, rerun3)** is **mostly functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. Mostly functional: HB-04 leaves no pre-establishment siting brief; drift exposure itself is live. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.

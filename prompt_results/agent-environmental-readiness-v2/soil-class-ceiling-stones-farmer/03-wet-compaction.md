# Stage 3 — Wet-ground compaction uplift

> Working wet soil raises compaction and drags yield.

## What works

- **Physics function.** `src/farmbench/engine/soil-grading.ts#compactionUplift` takes `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId`, `saturation` and live `waterFilledPoreSpace`. It caps at `0.25`, activates a wet uplift, and halves it under a controlled-traffic lane.
- **Writers.** `src/farmbench/engine/crop-operations.ts#compactionAfterPass` computes `{wetBase, uplift}` and is called from `crop-completion.ts` at planting (line ~1203) and `crop-operations.ts` for till passes (line ~1884). `compactionAfterPass` adds a flat `+0.15` wet base when live WFPS > 0.85.
- **Yield drag.** `compactionYieldFactor(compaction) = max(0.75, 1 - 0.6 * compaction)`. `soilGradingQualityFactor` adds the wet uplift and applies the compaction factor at harvest (`crop-completion-harvest.ts` line ~1033); the observation publishes `compaction` and a compaction projection (`observe-views.ts`).
- **Docs.** `lat.md/enterprise-economics.md` documents the uplift cap of 0.25, the `> 0.85` WFPS gate, controlled-traffic halving and the 0.75 compaction factor floor. `lat.md/crops.md#Soil` describes `isTrafficable` and soil physics.
- **Direct probe.** With an artificial wet state (`waterFilledPoreSpace:0.95`, 3,000 kg, 180 kPa), `compactionUplift` returned `0.1164`; dry (`0.4`) returned `0.0291`; wet + traffic lane returned `0.0582` (halved). The function itself is correct for inputs that contain wet WFPS.

## What is broken or missing for an AI agent

### Finding F-01 (High) — the wet branch is unreachable in real field states

The wet gates compare `dynamicWaterFilledPoreSpace(soil)` with `0.85`:

- `src/farmbench/engine/crop-zones.ts#dynamicWaterFilledPoreSpace` divides `waterMm` by `saturation * 1000` (`saturationWaterMm`), which is the saturated pore volume.
- `src/farmbench/engine/soil.ts#updateSoilWithFlux` clamps storage to `fieldCapacityMm` (line ~566: `Math.min(soil.fieldCapacityMm, ...)`); irrigation and burst spill also clamp to `fieldCapacityMm`.
- Texture constants in `src/farmbench/engine/soil.ts` (`CAPACITY`, `SOIL_NITROGEN_BASELINES` saturation) give a maximum reachable WFPS of `fieldCapacityMm / (saturation * 1000)`:
  - sand/sandy_loam ≈ 0.46–0.50, loam/silt_loam = 0.50, clay_loam ≈ 0.58, clay ≈ 0.51.
  - In a `updateSoilWithFlux` probe on the opening loam field, 50 mm, 100 mm and 300 mm rain all produced `waterMm ≤ 200` and `WFPS ≤ 0.50` (`wet? false`).

Consequences:

- `compactionUplift`'s `wet` branch and `compactionAfterPass`'s `+0.15` wet base never fire from real soil, even when the agent forces a pass on a trafficability-refused field with `trafficOverride:true`.
- The compaction drag that remains is only the dry term (`0.02 + 0.04*weightTerm + 0.02*pressureTerm`, about 0.06 at most per pass, and lower for typical equipment), so the "wet soil compounds compaction" premise of this prompt is not delivered.
- Unit test `tests/unit/engine/enh-slice-06.test.ts` uses `{waterMm:540, saturation:0.6}`, an impossible state under `updateSoilWithFlux`; it passes while the production path cannot reach the threshold.

## Fixes

1. **Align the wet gate with a reachable soil quantity.** In `src/farmbench/engine/soil-grading.ts#compactionUplift` and `src/farmbench/engine/crop-operations.ts#compactionAfterPass`, derive wetness from a reachable measure such as `plantAvailableWaterFraction(soil)` or `soilTrafficabilityReason(soil) === 'saturated'` (the trafficability gate already fires at `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`), or reinterpret `dynamicWaterFilledPoreSpace` as `waterMm / fieldCapacityMm` (so field capacity reads 1.0) and set the wet threshold at the intended 0.5–0.75 band. The current `0.85 * saturatedPoreVolume` path is unreachable with the published texture constants.
2. **Keep the two writers on one authority.** Pass a single `wet`/`wfps` signal from the state into `compactionAfterPass` and `soilGradingQualityFactor` instead of re-deriving it in two places with the same dead threshold.
3. **Regression test with a valid state.** Add a test using the opening loam state at field capacity (`waterMm = fieldCapacityMm = 200`, `saturation = 0.4`) that asserts the wet uplift exceeds the dry uplift; replace the synthetic `waterMm:540` fixture. Also exercise a `trafficOverride:true` forced plant on a saturated field and assert the compaction delta.

## Cited files

- `lat.md/enterprise-economics.md` (Varieties and soil grading — compactionUplift)
- `lat.md/crops.md` (Soil)
- `src/farmbench/engine/soil-grading.ts#compactionUplift`, `#compactionYieldFactor`, `#soilGradingQualityFactor`
- `src/farmbench/engine/crop-operations.ts#compactionAfterPass`
- `src/farmbench/engine/crop-completion.ts` (plant compaction write)
- `src/farmbench/engine/crop-completion-harvest.ts` (harvest wetUplift read)
- `src/farmbench/engine/crop-zones.ts#dynamicWaterFilledPoreSpace`
- `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `#CAPACITY`
- `tests/unit/engine/enh-slice-06.test.ts` (unreachable test fixture)

# Stage 06 — Planting calendar: right, too early, too late

**Stage verdict:** Fully functional for the flower calendar; one Low finding
(F-11).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify planting slopes, soil-temperature gate, final planting coverage and
that there is enough season for a bloom cut; replant and prevented-planting
paths.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Planting window | catalog `planting.window` May 1 – Jun 15; `optimal_window` May 10 – 30; `get_crop_guide` publishes both | source-verified |
| Slope | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.sunflower_flowers`: optimal DOY 140, early 0.003/d, late 0.007/d, `minSoilTempC: 6.7`; `#plantingDateYieldFactor` | source-verified |
| Soil temp gate | `src/farmbench/engine/crop-zones.ts` → `timing-curves.ts#soilTemperatureGate` (calibrated gate is not used for flowers, so the 6.7 °C gate applies) | source-verified |
| Seedbed crusting | `timing-curves.ts#crustingEmergenceLossFraction`; `plantingFitness` in crop completion | source-verified |
| Final planting | `timing-curves.ts#FINAL_PLANTING_DAYS` has no `sunflower_flowers` row → `finalPlantingCoverage` returns `no_deadline_priced` (F-11) | source-verified |
| Replant | `src/farmbench/tools/registry-work-order-planting.ts` (`replant` flag, `replantAssumptionsFor`, `replantEconomics`) rebinds seed/labour/machine and creates a new stand; flower replant uses the same path | source-verified |
| Insurance | `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` returns false for flower ids; `createInsurancePolicy` throws `NON_BUSHEL_LOT` (intentional, flowers uninsured) | source-verified |
| Season feasibility | 720 GDD per cut at base 6.7; `stageForStandGdd` opens `flowering` at 360 GDD. With a May–June planting the first cut lands in the July window (≥ ~30–40 days), and the reset adds ~30 days per subsequent cut inside Aug/Sep windows. A late planting pushes bloom past the last window (Sep 25) → no cuttable stage | source-verified |
| Observation | `get_crop_guide` planting/optimal window + `finalPlantingDay`; planting warnings `past_final_planting` (never fires for flowers, F-11) | source-verified |

## Verified reality

- The planting-timing slope and 6.7 °C soil gate are live and move yield.
- The window/cut math leaves enough season for 3 cuts when planted in the
  optimal window; a very late planting cannot reach a July/August window.
- Prevented-planting insurance is intentionally closed for this crop, so the
  "same calendar" requirement is vacuous here (documented in F-11).

## Finding

- F-11 (Low) — no final-planting day row for `sunflower_flowers`.

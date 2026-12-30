# 03 — Rain-driven erosion and nutrient runoff

## Scope

Does rainfall actually remove soil and P/K from a field, with real state mutation and settlement?

## What the design promises

- `lat.md/crops.md#Soil`: "`erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` price losses".
- `lat.md/environmental-systems.md#Environmental readiness integration`: "an erosion/nutrient debit"; "tile drainage with pond depth reaches `updateSoilWithFlux`"; "grid truth is live".
- `lat.md/land-water.md#Drainage`: `waterwaySedimentLossKgHa` prices failure and erosion.

## The live path (source-verified)

1. **Per-field weather and soil water.** `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts`, around line 120) computes `localWeather = weatherForField(...)`, then a quarter-day `updateSoilWithFlux` with `precipitationMm = precip/4`, tile drainage, and a `waterFlux.runoffMm`.
2. **Runoff depth.** `runoffDepthMm = Math.max(drought ? 0 : precip/4, waterFlux.runoffMm)`.
3. **P/K runoff.** For "managed" fields, `runoff = runoffForField({field, precipMm: runoffDepthMm, phosphorusKgHa: soilAfterWeather.…})` (`soil.ts:1394`). `runoffForField` calls `phosphorusPotassiumRunoffKgHa` (`soil.ts:1435`) with `slopePct = slopePctForField(field)` (C=6, B=3, otherwise 1) and `coverPct = coverFractionForField(field)` (0.1 bare / 0.6 crop + residue/20000, capped +0.2). The runoff is then applied with `applyNutrientFlux(..., losses: runoff)` so the soil P/K pools genuinely fall; the loss is bounded by the excess above `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA = 12` and `POTASSIUM_RUNOFF_THRESHOLD_KGHA = 90`.
4. **Erosion.** `createAgronomySystem` (`agronomy.ts:1540`) computes `erosionRateKgHa = erosionLossKgHaPerYear({slopePct, annualRainMm: 900 + precip*10, coverPct, residueKgHa}) × tillagePolicyFor(field).erosionMultiplier`. `erosionLossKgHaPerYear` (`soil.ts:1246`) is `2000 × (0.2 + slope*0.12) × (rain/800) × max(0.05, 1 − 0.7*cover − 0.25*min(1, residue/4000))`. The annual rate is persisted to `field.erosionLossKgHa`; the Night tick debits `erosionRate/365` kg/ha via `applyErosionSoilDebit` (`soil.ts:1487`).
5. **Waterway sediment.** On tiled fields, `waterwaySedimentLossForField` (`tile-drainage.ts:799`) calls `waterwaySedimentLossKgHa` (`tile-drainage.ts:774`) with the night-tick runoff depth and slope, adds the sediment to `nightlySoilLossKgHa`, and charges it through the same `applyErosionSoilDebit` (resolving the former dead-code/settlement bypass).
6. **Observability.** `field.erosionLossKgHa` and `cropStand.soilLostKgHa` are both written, and `buildObservation` surfaces them through `get_field_status`/`get_erosion_status`.

## Magnitude check (arithmetic on the current constants)

For `F-001` (soilClass `B`, 40 ac, P 38, K 200, OM 4.2, residue 0):
- bare (`cover 0.1`), `annualRain ≈ 900`: `2000 × 0.56 × 1.125 × 0.93 ≈ 1,172 kg/ha/yr`, conventional; `no_till ≈ 293 kg/ha/yr`.
- with a crop (`cover 0.6`): `≈ 730` conventional, `≈ 183` no-till.
- the nightly debit is `erosionRate/365` → `lossFraction = min(0.002, nightly/100000)` → about `3.2/100000 = 3.2e-5` per night, 2× surface enrichment. Over a year that is ≈ 2–2.5% of the P/K/OM pools (P 38 → ~37.1, K 200 → ~195, OM 4.2 → ~4.13).
- P/K runoff additionally removes `(pool − threshold) × 0.02 × transport` per rain tick; `transport ≤ 0.54` (slope 3, cover 0.1), measured with the current function: 5 mm gives P 0.056 / K 0.238 kg/ha and 30 mm gives P 0.281 / K 1.188 kg/ha on the opening pools. In a wet season this is of the same small order.

**Result: the physics is live and directional, but it is a starting-pool soil proxy.** The real pool sizes (P 38, K 200) swamp the annual loss; the same P/K pools are also the crop's nutrient supply, so the debit is real but small.

## What is broken or missing

1. **Bare fields never erode until "managed".** The `managedField` gate (`cropStand`/`residueKgHa`/`erosionLossKgHa`) means the most erodible state (opening bare soil) has `erosionLossKgHa = 0` and `runoffForField = {0,0}`. An agent sees no erosion until after its first action. (Medium, `source-verified`)
2. **`annualRainMm: 900 + precip*10` is a single-tick rain proxy**, not a seasonal rainfall total; a dry tick can change the annual rate and the "annual" erosion loss swings tick to tick. (Low, `source-verified`)
3. **Waterway sediment is night-only and uses one night's 6-hour rain depth.** Daytime rain events produce no waterway sediment; a seasonal waterway loss can understate by ~4×. (Low, `source-verified`)
4. **`erosionLossKgHa` is an annual rate, on the same field as event quantities.** `get_erosion_status` publishes it as "season soil loss" together with an accumulated `soilLostKgHa`, so an agent cannot tell that one is a rate and one is a running total. (Low, `source-verified`)
5. **Read/settle runoff mismatch.** See `01-orientation.md` item 5 (`get_erosion_status` passes daily precip, settlement uses quarter-day). (Low, `source-verified`)

## Fixes

- Replace the `managedField` gate with an explicit "bare soil" case: absent crop and residue ⇒ `coverPct = max(0.05, residue/20000)` and erosion/runoff computed.
- Replace `900 + precip*10` with a persisted seasonal rain accumulator (the field already has `seasonPrecipMm`); or use the catalog climate mean.
- Charge waterway sediment from each runoff event (all four phases), not only Night, or aggregate the day first.
- Rename the published field to `annualErosionRateKgHaPerYear` beside `soilLostKgHa` (or document it), and compute the announced runoff with the same depth the settlement uses.

## Verification

Source: `src/farmbench/engine/soil.ts:1246` (`erosionLossKgHaPerYear`), `:1373` (`slopePctForField`), `:1383` (`coverFractionForField`), `:1394` (`runoffForField`), `:1435` (`phosphorusPotassiumRunoffKgHa`), `:1487` (`applyErosionSoilDebit`); `src/farmbench/engine/agronomy.ts:1540–1577`; `src/farmbench/engine/agronomy-field-weather.ts` (~300–355); `src/farmbench/engine/tile-drainage.ts:774`; `src/farmbench/engine/observe-views.ts` (~5620).

Probe log: `/tmp/probe_plant2.ts`, `/tmp/probe_plant6.ts`, `/tmp/probe_speed3.ts` (temporary). The full planting→erosion probe was blocked at the planting gate by the auto lay-up; no runtime erosion numbers were captured, so the magnitude section is arithmetic on current constants (`source-verified`).

- Evidence class: `source-verified` (settlement path); `runtime-probed` (gates)
- Outcome: **live but low-magnitude**

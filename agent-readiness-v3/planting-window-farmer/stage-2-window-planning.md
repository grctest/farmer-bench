# Stage 2 — Window planning

## Intended behavior

The timing specialist should choose each field's planting day from published per-crop early/late yield slopes and a soil-temperature gate, then clear the frost-tender gate for frost-sensitive crops before booking. `lat.md/crops#Planting timing and weather losses` names `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, and the calibrated Plan 29 tiers `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#floweringHeatYieldFactor`. `lat.md/land-water#Irrigation hazards and frost` names `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS` and `#frostPlantingGate`.

## What works now

- The **legacy** slope table is live. `PLANTING_SLOPES` (`timing-curves.ts:32-129`) gives corn optimum Jan 121 with −0.4%/day early and −0.9%/day late; soybean Jan 131 with −0.3%/−0.7%. `plantingDateYieldFactor` is applied at settlement in `src/farmbench/engine/crop-completion.ts:434-437` and in the zoned path `src/farmbench/engine/crop-zones.ts:387`. Probe: corn planted on the optimum settled at `plantingFitness:1.0`; 58 days late settled at `0.478` (= 1 − 58×0.009), exactly the published late slope.
- The **legacy** soil-temperature gate is live but as a *soft* yield term: `germinationFactor(field.soil.temperatureC, minSoilTempC − coldTolerance×4, 1)` at `crop-completion.ts:463-474`.
- The frost-tender gate is reachable: `frostPlantingGate` (`water-rights.ts:640-684`) lists pumpkin, dry_bean, potato, corn_early, sugar_beet (`:618-624`). Probe: potato with `forecastMinC:-1` returned `FROST_RISK`, `failedStandRisk:0.65`, `requiresOverride:true`; with `frostOverride:true` the order was accepted. Corn and soybean are deliberately not frost-tender.

## What is broken or missing now

1. **The calibrated window tech tree is dead code (PW-01, High).** A whole-repo caller trace finds no live consumer of:
   - `calibratedPlantingYieldFactor` (`timing-curves.ts:310`) — the flat-optimum + tiered late-penalty curve (corn Apr 20–May 5 flat, −0.5%/day May 11–20, −1.5%/day after).
   - `calibratedPlantingSoilTempGate` (`:330`).
   - `crustingEmergenceLossFraction` (`:358`), `replantTriggered` (`:406`), `floweringHeatYieldFactor` (`:457`).
   The only references are definitions in `timing-curves.ts`, unit tests (`tests/unit/engine/calibrated-agronomy.test.ts:12-98`) and `scripts/calibration-report.ts:477`. The live settlement uses the older single-point slope instead, so the flat "optimum window" the docs describe does not exist in play: every day away from Jan 121 costs yield, including days inside the published optimum band.
2. **The agent cannot see any of these windows (PW-02, High)** — see stage 1.
3. **Soil-temperature gate disagrees between booking and settlement (PW-03, High).** `registry-work-order-planting.ts:580-595` warns `cold_seedbed:T` but only *rejects* root crops at `COLD_SEEDBED_ZERO_YIELD` (`:596-605`); all other crops are booked. Settlement then uses the **completion-day** soil temperature (`crop-completion.ts:463-470`) and `germinationFactor` returns exactly 0 below the minimum (`src/farmbench/engine/varieties.ts:157`). Probe: corn booked on run day 1 (soil temp 10.0, no `cold_seedbed` warning) settled next day with `seedQuality:0` and `yieldPotentialPerAcre:0`. Conversely, a day-62 order warned `cold_seedbed:9.6C` but settled with `seedQuality:0.682` and 121.8 yield because the completion-day soil was warmer. The up-front gate is neither sufficient nor necessary for the realized outcome.
4. **Two conflicting final-planting tables (PW-06, Medium).** `FINAL_PLANTING_DAYS` in `timing-curves.ts:687-702` sets corn 150 / soybean 170; `RMA_CROP_PROFILES` in `src/farmbench/engine/calibrated-finance.ts:132,145` sets corn 151 / soybean 166. The settlement void is priced from the former; the insurance policy reports and settles prevented-planting against the latter. A timing agent can be "on time" for one and void for the other.
5. **Frost override is notice-only (PW-05, High).** `failedStandRisk` (0.3/0.65) is returned in the `FROST_RISK`/override result but is never used in a seeded roll; `frostRiskFlag:true` written at `registry-work-order-planting.ts:739-748` has no reader outside invariant type checks (`src/farmbench/engine/state/invariants-foundation.ts:118-119`). The only way an overridden frost planting actually dies is the generic nightly frost-kill in `agronomy.ts:905-915`, which is not driven by the flag or the published risk.

## Exact fixes

- Wire the calibrated tiers into the live path: in `src/farmbench/engine/crop-completion.ts:428-449`, replace `plantingDateYieldFactor(timing.crop, plantingJanDay)` with `calibratedPlantingYieldFactor(calibratedPlantingCropForCrop(crop.id), plantingJanDay)` when the crop is corn/soybean/spring grain (keep the legacy curve as fallback), and replace the germination threshold with `calibratedPlantingSoilTempGate`. Regenerate golden hashes deliberately, since this changes standard physics.
- Price the seedbed gate once at order creation: compute `germinationFactor` in `registry-work-order-planting.ts:580-595` and carry the resulting `seedQuality` in `effectData`; have `crop-completion.ts:463-474` consume it instead of re-reading soil temperature at completion. This removes the warn-now/zero-later contradiction.
- Publish windows via `get_crop_guide` and the observation deadlines (stage 1 fix) using `CALIBRATED_PLANTING_WINDOWS` and `FINAL_PLANTING_DAYS` as the single source; derive `RMA_CROP_PROFILES.finalPlantingDay` from the same table to close PW-06.
- Consume `frostGate.failedStandRisk` in `crop-completion.ts` with a seeded draw on a dedicated `planting.frost` RNG stream: on failure set the new stand to `stage:'failed'` and `deathCause:'frost'`; otherwise clear `frostRiskFlag`. This makes the override a priced decision, not a label.

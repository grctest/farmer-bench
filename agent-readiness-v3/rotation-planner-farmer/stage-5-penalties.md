# Stage 5 — Penalties

## Intended behavior

Tight rotations must carry pathogen/weed pressure, continuous-corn must hit a 5–15% yield ceiling, and zone-aware penalties must reach quality identically on realism fields. `lat.md/crops#Crop quality and rotation memory` names `ROTATION_INTERVAL_YEARS` and `refinedRotationQualityFactor` for pathogen/weed pricing; `lat.md/crops#Yield and harvest` states `continuousCornYieldFactor` applies the 5–15% continuous-corn ceiling and `soilMemoryYieldFactor` handles legacy carryover; `lat.md/crop-operations#Harvest losses and field history` names `rotationPenaltyForFieldZone` and `mergeFieldZoneHistoriesToField`; `lat.md/crops#Tillage strategy and field plans` says the zone-aware penalty now reaches quality.

## What works now

- Pathogen/weed pressure is real and reaches quality: `agronomy.ts:1002` applies `refinedRotationQualityFactor`, which internally multiplies by `1 - 0.08*rotationPathogenPressure` and `1 - 0.04*rotationWeedPressure` (`crop-quality.ts:304-305`). Probe: tight corn `0.781` vs diverse `1.019` (bounded `[0.72, 1.05]` at `crop-quality.ts:306`). `soilMemoryYieldFactor` is wired into `physicalQuality` at `agronomy.ts:854`.
- `continuousCornYieldFactor` itself is correct: `[1, 0.95, 0.90, 0.85]` for years 1–4, with published constants at `crop-quality.ts` counterpart `src/farmbench/engine/yield.ts#CONTINUOUS_CORN_YIELD_PENALTY_PCT` (`yield.ts:168-191`).
- Zone helper math is correct: `rotationPenaltyForFieldZone` (`field-history.ts:338`) reads `zoneHistories` when zones exist, else field history; `zonedRotationPenaltyFactor` (`field-history.ts:360`) acre-weights penalties. Probe: a zone-less field returns `1` (by design, legacy-frozen); a zoned field with empty `zoneHistories` also returns `1`.

## What is broken or missing now

- **Continuous-corn yield ceiling is dead (F-05).** `continuousCornYieldFactor` (`src/farmbench/engine/yield.ts:177`) has **no caller** in the live harvest/yield path: a `src` symbol search finds only its definition, the public-barrel re-exports and tests. `crop-completion.ts` computes realized yield from `yieldPotential` → `biologicalYield` → `harvestedYield` (`crop-completion.ts:722-759`) with no continuous-corn term. So the documented 5–15% ceiling is cosmetic; the only continuous-corn effect is the much smaller quality hit in `refinedRotationQualityFactor`.
- **Zone-history path is not wired (F-06).** `zonedRotationPenaltyFactor` reads `field.zoneHistories` (`field-history.ts:361`), but no gameplay code writes that seam: a `src` search for `zoneHistories` finds only its type declaration (`state/field-state.ts:91`), invariants, and the field-history helpers. Zone harvest updates `zone.priorCropHistory` (`crop-zones.ts:645/677/860`, `appendZoneHistory` at 881) and `crop-zone-commit.ts` passes it as `priorHistory` to `plantZone`/`replantZone`, but never merges it into `field.fieldHistory` or `field.zoneHistories`. `rotationPenaltyForZone` (`crop-zones.ts:901`) is likewise defined but never called during zone growth (`advanceAllZones` receives weather/GDD only, `agronomy.ts:1039-1046`). Net effect: a realism run's zone-aware rotation penalty does not reach field quality; only the field-level `refinedRotationQualityFactor(field.fieldHistory, ...)` can act, and zone harvests do not update that history.
- Standard runs are intentionally zone-less (`zonedRotationPenaltyFactor` returns 1), so this is a realism-mode correctness gap, not a standard-hash regression.
- No penalty readout is exposed to the agent (stage 1/3), so the agent cannot verify it dodged the penalty before harvest.

## Exact fixes

1. Call `continuousCornYieldFactor(consecutiveCornYears)` in the harvest settlement of `src/farmbench/engine/crop-completion.ts` near `biologicalYield`/`harvestedYield` (lines 722-759), deriving `consecutiveCornYears` from `field.fieldHistory` (or `rotationAcceptance(...).consecutiveYears + 1`) and multiplying the biological or harvested yield by the returned factor; add a fixed-seed two-year corn-after-corn test.
2. Merge zone harvest history into the field at harvest: call `withFieldAndZoneHistory` (`field-history.ts:262`) or write `field.zoneHistories` from `zone.priorCropHistory` in `src/farmbench/engine/crop-zone-commit.ts` harvest branch (line 217+), so `zonedRotationPenaltyFactor` sees the data and `mergeFieldZoneHistoriesToField` keeps field/standard agreement.
3. Apply `rotationPenaltyForZone` (or pass its factor as `managementQuality`) inside zone growth in `advanceAllZones` / `src/farmbench/engine/crop-zones.ts`, so per-zone tight rotations are priced on the zone itself rather than only at field roll-up.
4. Surface the combined penalty factor via the stage-1 `get_field_rotation` tool so the agent can see whether a planned crop is tight before committing.

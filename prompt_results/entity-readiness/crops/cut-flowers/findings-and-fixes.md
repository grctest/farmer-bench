# Cut-flowers findings and fixes

All findings are **source-verified** in the current tree unless marked. No runtime probe. Each fix names the exact file/symbol with one positive and one negative regression scenario.

## CF-01 (High, economic) — Florist demand is far below production capacity

- **Where:** `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES` (120), `#FLORIST_DEMAND_MAX_BUNCHES` (480), `#floristDemandCapBunches`, `#settleFloristDemand`; `src/farmbench/catalog/data/crops/cut_flowers.json` (`12,000 bunch/ac`); `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (2,400 bunches).
- **Why:** One acre can produce 25–100× the annual premium demand, so most bunches clear at cull or paid disposal while cooler operating and cut labour are fixed. The premium channel cannot price the crop's yield.
- **Fix:** Scale the demand band with enterprise size (e.g. per-acre or per-contract demand), add more florist buyers/contracts, or lower the catalog yield ceiling so supply and demand are calibrated. Owner: `flower-enterprise.ts` constants.
- **Positive regression:** a 1-ac block with 12,000 bunches clears a majority at florist grades, and net margin is reported separately from the paper gross.
- **Negative regression:** a two-bunch boutique still settles at premium and a cull lot still refuses premium.

## CF-02 (Medium) — Cooler gate at cut is serviceability-only and the lot is not linked

- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (calls `flowerCoolingGate`, not `flowerCoolerCapacityGate`; `heldStorageQuality` has no `storageStructureId`); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
- **Why:** A lot larger than the cooler can be minted, and because the lot is not linked, a cooler that fails after harvest keeps pricing the holding conditions stamped at cut until `hold_flowers` is called.
- **Fix:** At cut, call `flowerCoolerCapacityGate(state, bunches, cooling.structureId)` and stamp `storageStructureId: cooling.structureId` on the lot.
- **Positive regression:** cutting 3,000 bunches into a 2,400-bunch cooler queues the order `COOLER_FULL`; a failed cooler after harvest drops the lot's grade on the next Night.
- **Negative regression:** a 100-bunch cut into a healthy cooler settles unchanged.

## CF-03 (Medium) — Rain on open blooms never reaches the grade

- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (`rainDamagePct: 0`); `src/farmbench/engine/crop-quality.ts#evaluateFlowerQuality` (no rain input).
- **Why:** The prompt's bad-weather case (rain damages open blooms or prevents a cut) is not modelled; the overlay is hardwired dry.
- **Fix:** Pass a weather-derived `rainDamagePct` from `dailyWeather`/forecast into `harvestQualityOverlay`, and add a rain term to `evaluateFlowerQuality` (or a cut gate).
- **Positive regression:** cutting on a 20 mm day lowers the grade.
- **Negative regression:** a dry cut is bit-identical to today.

## CF-04 (Medium) — No final-planting date or RMA profile for cut_flowers

- **Where:** `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` (no key) → `#finalPlantingDayForCrop` null → `#finalPlantingCoverage` returns `no_deadline_priced`.
- **Why:** Prevented-planting and final-planting coverage cannot be earned, so the insurance leg of a late season is missing.
- **Fix:** Add a `cut_flowers` final-planting day (e.g. May 20 catalog end) to `NON_RMA_FINAL_PLANTING_DAYS` or an RMA profile.
- **Positive regression:** planting May 25 is `void_uninsured` with the 0.7 factor.
- **Negative regression:** planting April 20 is `covered`.

## CF-05 (Medium) — `predictedFloweringDay` is stale after a cut

- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (reset branch does not recompute `predictedFloweringDay`); `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`.
- **Why:** After cut 1 the stand has zero GDD but still publishes the original bloom day, misleading the next-cut decision (`gddToNextCut` is correct, so the readout is contradictory).
- **Fix:** Recompute `predictedFloweringDay` from the current day and `gddTarget` in the reset branch.
- **Positive regression:** after cut 1 the projection moves to the next cycle.
- **Negative regression:** before any cut the projection is unchanged.

## CF-06 (Low) — `get_crop_guide` omits the cut plan

- **Where:** `src/farmbench/tools/registry/observability.ts` crop-guide block (~1633-1860); the plan is only in `get_field_status.flowerCutting`.
- **Fix:** Publish `cutting.windows`, `expected_cuts_per_year` and `maturity_stage` in the guide.

## CF-07 (Low) — No rotation interval row for cut_flowers

- **Where:** `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (no `cut_flowers` key) → `#rotationPathogenPressure` defaults the interval to 1.
- **Fix:** Add an explicit interval (e.g. 2-3 years for a Sclerotinia host) so the fallback is intentional and documented.
- **Positive regression:** a cut_flowers succession after dry bean prices pressure at the published interval.
- **Negative regression:** a first-time field is unaffected.

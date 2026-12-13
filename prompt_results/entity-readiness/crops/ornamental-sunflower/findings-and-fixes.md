# Ornamental sunflower findings and fixes

All findings **source-verified**; no runtime probe. Each fix names the exact symbol with positive and negative regression scenarios.

## OS-01 (High, economic) — Florist demand far below production capacity

- **Where:** `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES` (120), `#FLORIST_DEMAND_MAX_BUNCHES` (480), `#floristDemandCapBunches`; `sunflower_flowers.json` (`5,400 bunch/ac`); `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (2,400 bunches).
- **Why:** One acre at the ceiling is ~11× the maximum annual premium demand, and the cooler holds more than the demand cap; surplus clears at cull or disposal against fixed cooler and labour cost.
- **Fix:** Scale demand with enterprise size or add buyers/contracts; alternatively re-calibrate the yield ceiling. Owner: `flower-enterprise.ts`.
- **Positive regression:** a 1-ac block settles most bunches at florist grades.
- **Negative regression:** a cull lot still refuses premium.

## OS-02 (Medium) — Cooler gate at cut is serviceability-only; lot not linked

- **Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
- **Why:** Over-capacity lots can be minted and a post-harvest cooler failure does not downgrade an unlinked lot.
- **Fix:** Call `flowerCoolerCapacityGate` and stamp `storageStructureId` at cut.
- **Positive regression:** over-capacity cut queues `COOLER_FULL`; failed cooler drops grade next Night.
- **Negative regression:** a small cut into a healthy cooler is unchanged.

## OS-03 (Medium) — Rain and wind damage on blooms not modelled

- **Where:** `applyFlowerHarvestCompletion` (`rainDamagePct: 0`); `src/farmbench/engine/crop-quality.ts#evaluateFlowerQuality`.
- **Fix:** Derive `rainDamagePct` and a wind term from weather and pass them into the overlay; add a rain cut gate.
- **Positive regression:** a wet/windy cut day lowers the grade.
- **Negative regression:** a calm dry cut is bit-identical.

## OS-04 (Medium) — No final-planting date / RMA profile

- **Where:** `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS` (no `sunflower_flowers` key).
- **Fix:** Add the June 15 catalog end as the final-planting day (or an RMA profile).
- **Positive regression:** June 20 planting is `void_uninsured` at 0.7.
- **Negative regression:** May 15 is `covered`.

## OS-05 (Medium) — Pollination moves yield only; shared rotation interval missing

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (incremental yield × pollination); `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` (no ornamental key) → `#rotationPathogenPressure` reads 2 seasons.
- **Why:** The prompt expects bloom/stem quality to respond to pollination; only bunch count does. And the ornamental shares Sclerotinia with sunflower (interval 2) but is read at interval 1.
- **Fix:** Add a pollination term to the flower quality evaluation (or document that bunch count is the response), and add `sunflower_flowers: 2` to `ROTATION_INTERVAL_YEARS`.
- **Positive regression:** a paid hive raises grade as well as bunch count; a sunflower→ornamental succession prices four seasons of Sclerotinia.
- **Negative regression:** no hive keeps the current factor 1 path.

## OS-06 (Medium) — `predictedFloweringDay` stale after a cut

- **Where:** `applyFlowerHarvestCompletion` reset branch; `src/farmbench/engine/phenology.ts#predictedFloweringDayFor`.
- **Fix:** Recompute the projection on reset.
- **Positive regression:** after cut 1 the projection moves to the next cycle.
- **Negative regression:** pre-cut projection unchanged.

## OS-07 (Low) — `get_crop_guide` omits the cut plan

- **Where:** `src/farmbench/tools/registry/observability.ts` crop-guide block.
- **Fix:** Publish `cutting.windows`, `expected_cuts_per_year`, `maturity_stage`.

## OS-08 (Low) — No `sunflower_flowers` rotation interval row

- **Where:** `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`.
- **Fix:** Add an explicit interval (folded into OS-05).

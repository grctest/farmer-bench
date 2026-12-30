# Verification — corn (early hybrid)

## Evidence contract status

- **Seed / ruleset / observability / detail / perturbation / difficulty / stance / horizon:** 1 / `standard` / `full` / `herd` / `baseline` / `standard` / `pragmatist` / 365 (730 for boundary rows).
- **Runtime probes:** **none authorised and none executed.** No test, lint, typecheck, `lat check`, full check chain, or live provider was run.
- All claims in this report are **source-verified**; catalog figures are **committed-artifact**. Repeated at seeds 2 and 3 is asserted for determinism only from source (`dailyWeather(seed, day)` is a pure seeded function); no probe was executed to confirm numeric equality across seeds.

## Source-derived checks performed

| Check | Result |
|---|---|
| `corn_early` catalog row `gdd 10/30/1250`, plant Apr 10–May 25 (opt Apr 15–May 5), harvest Sep 5–Oct 15, 195 bu/ac, 460¢/bu, 33,500 seeds/ac, 0.955, flags `row_crop`/`stubble_crop`/`storage_sensitive` | confirmed in `src/farmbench/catalog/data/crops/corn_early.json` (committed-artifact) |
| `CALIBRATED_PLANTING_WINDOWS.corn_early` 105–125 (Apr 15–May 5), late tiers 126–140 (.005/day), 141+ (.015/day) | confirmed; `calibratedPlantingCropForCrop('corn_early') === 'corn_early'` (no full-season hijack) |
| `PLANTING_SLOPES.corn_early` legacy (optimalDay 115, early .004, late .012, minSoil 10) | present; superseded in completion by calibrated window |
| `varieties.json` `corn_early_95rm` crop_id `corn`, yield 96, disease 55, maturity_offset −8, seed premium −4% | confirmed |
| engine `VARIETIES` `corn_early_95rm` gdd 1150, seedCost 9408 vs `corn-95rm` 9800 | confirmed |
| `grain-handling.json` has only `corn`, no `corn_early` row | confirmed; alias via `grainHandlingCropIdFor('corn_early') = 'corn'`, `marketCrop('corn_early') = 'corn'` |
| RMA `corn_early` provisional profile (APH 187.2, final day 155) | confirmed (contradicts prompt "non-RMA" claim) |
| `UNHARVESTED_HISTORY_MARKERS` = pumpkin, dry_bean only | confirmed — F-2 |
| `REPLANT_TRIGGERS` has corn/soybean/oats/barley/pumpkin/canola/potato/sugar_beet, no corn_early | confirmed — F-1 |
| `STORAGE_SENSITIVE_CROP_IDS` includes corn_early; `SPECIALTY_CROP_IDS` excludes | confirmed |
| `REPLANT_TRIGGERS`/`hasReplantTriggerForCrop` call sites | `crop-zones.ts` (`cropWeatherStress`), `observability.ts` (`getReplantAdvice`) |
| `get_crop_guide` handling lookup exact `profile.crop_id === catalogCrop.id` | confirmed → null for corn_early — F-3 |
| `elevator.ts#assertLotSaleable` aliases corn_early→corn (gate 15, severe 22) | confirmed |
| `specialty-contracts.ts#isCornEarlyVariety` blocks ip_corn unless offType within tolerance | confirmed |
| `finalPlantingCoverage` void → 0.7 factor; applied in `crop-completion.ts` | confirmed |
| `frostKillFactor` and `FROST_CROP_HARDINESS_C` corn and corn_early both +2 °C | confirmed; escape is via earlier GDD, not hardiness |
| `floweringHeatGroup` maps corn and corn_early to `{corn, VT_R1}` | confirmed |
| `waterStressCropIdFor('corn_early') = 'corn'` | confirmed |
| `diseaseSeverityYieldFactor`, `gray_leaf_spot` max 0.18, grade US No. 2 < 0.92 | confirmed |
| `standingShatterPct` accrues at Night after maturity | confirmed (phenology.ts) |
| `harvestHorizonDaysForCrop('corn_early', 0) = 365`; default fallback 365 | confirmed |
| `terminate_crop` only for failed/cover stands (`terminationAllowedForStand`) | confirmed; mature unharvested hybrid cannot be terminated |
| `seed-corn_early` SKU at 1c/seed; engine variety cost 9408 | confirmed |

## Replay and year-boundary assertions (source-derived, not probed)

- **Tick replay:** `runTick` recomputes from a deterministic state; `assertStateInvariants` runs after each tick; postings guarded by work-order status, so replay cannot double-post seed/fuel/drying.
- **Day 365:** `clock.advancePhase` rolls `yearIndex + 1` with no clearing of `fieldHistory`, `cropStand`, `weedSeedbank`, `soil.compaction`, lots, or finance. `writeCarryOverFieldMarker` is a no-op for `corn_early` (F-2).
- **Day 730:** the 365-day horizon harvest window (Sep 5–Oct 15, year offset 0) recurs; prior `fieldHistory` provides rotation penalties; good/bad stands remain on their fields until harvested/terminated.
- **No phantom lot/cash:** only `crop-completion-harvest.ts` creates a grain lot on harvest completion; an unharvested stand adds no lot, no straw, no cash.
- **NAV:** `computeNav = cash + inventory + growingCropValue - liabilities`; unharvested stand value comes from `growingCropValueCents` (0 when `stage === 'failed'`), not a sale lot.

## Explicit non-re-probed statements

- No fixed-seed public-dispatcher probe was run; per prompt §1.5 this audit relies on current source.
- Seeds 2 and 3 and the `realism_v1` frost-pocket path are verified by source structure only (seeded weather + microclimate profile), not by executing a run.
- The 730-day horizon is verified by `clock`/`harvestHorizonDaysForCrop` source, not by running two seasons.
- Economic amounts (seed 9,408¢/ac, 195×460 ceiling, drying 4–8¢/bu) are read from source/catalog; actual realized P&L is not probed.

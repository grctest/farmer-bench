# Verification: Barn / machine shed

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no probe authorized; no tests, check chain, provider or lat CLI).

## Verified in source

- Opening structures and their footprints/conditions/resale
  (`engine/scenario.ts:119-135`).
- Build specs and one-shot capital posting for fixed structures
  (`engine/infrastructure-assets.ts:323-342,751-802`).
- Housing capacity from barn floor area and failed-barn refusal
  (`tools/registry/housing.ts:225-249`, `engine/infrastructure-assets.ts:140,1131`).
- 20-head loss applied in `move_herd` (`tools/registry/housing.ts:379-399`).
- `barnCapacityLossHead` matches `barn` and `machine_shed`
  (`engine/infrastructure-assets.ts:1141-1147`).
- Storm cap 40%, flood exposure 15%, flood protection stamp
  (`engine/infrastructure-assets.ts:122,125,1233-1365,1569-1611`).
- Lay-up square-footage gate and re-checked cover
  (`tools/registry/machinery-logistics.ts:1362-1540`;
  `engine/machinery-system.ts:2370-2401`).
- Storm spares laid-up machines (`engine/infrastructure-assets.ts:1393`).
- Resale/auction helpers with live handler callers
  (`engine/machinery.ts:488,1822`; `tools/registry/machinery-auction.ts:199`).

## Not verified / not re-probed

- `STRUCTURE_FAILED_CONDITION_PCT` exact value and whether one 40% storm can fail a barn.
- Breakdown hazard / grounding paths.
- `assertStateInvariants` head and machine conservation line by line.
- Any 365-day economic outcome.

## Queries used

`rg` over `src`: `barnCapacityLossHead|HOUSING_SQ_FT_PER_HEAD|SHED_SQ_FT_PER_IMPLEMENT|layUpCoverActive|laidUp`;
`grain_bin_hopper|ROOT-STORAGE|ROOT-STORE|grain_dryer|machine_shed`;
`advanceStoredCropQuality|grainGradeAfterStorageDays|resaleValueAtCondition|auctionRealisedGrossCents`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified against current source (read/grep only; no bash, no tests, no harness, no model
provider, no lat CLI):

- BS-01: `applyMachineStormDamage` still skips `laidUp` first at
  `infrastructure-assets.ts:1393`; `layUpCoverActive` has only the cold-exposure caller
  (`machinery-system.ts:2563`). Confirmed.
- BS-02: `barnCapacityLossHead` still matches `barn`/`machine_shed`
  (`infrastructure-assets.ts:1141-1147`) and feeds `Math.max` at `housing.ts:384-387`.
  Confirmed; fix improved to also remove the seam collapse (NEW-01).
- BS-03: `events.ts:1183-1189` passes `assetIds` but no structure targets, so every structure is
  damaged (`infrastructure-assets.ts:1261-1273`). Confirmed.
- BS-04: opening structures have no `infrastructureAssetId` (`scenario.ts:119-135`);
  `OPENING_INFRASTRUCTURE` covers only `grain_bin`/`silo` (`scenario.ts:195-201`). Confirmed.
- NEW-01: `Math.max` under-charges two failed physical barns (`housing.ts:384-394`).
- NEW-02: a storm sets `floodProtected: false` without notice or refund
  (`infrastructure-assets.ts:1286`).
- `STRUCTURE_FAILED_CONDITION_PCT` is 20 (`infrastructure-service.ts:33`), so one 40% storm
  takes the opening barn 70 -> 30 (not failed) and a second takes it to 0 (failed). This
  settles an open item from the original "Not verified" list by source arithmetic.

Could not be re-verified: any dispatcher/runtime outcome, 365-day economics, breakdown hazard
paths, and line-by-line invariant conservation. Runtime not re-probed.

Queries used: `rg`-equivalent greps for `applyMachineStormDamage|barnCapacityLossHead|
applyStructureWeatherDamage|STRUCTURES|FAILED_BARN_CAPACITY_LOSS_HEAD|SHED_SQ_FT_PER_IMPLEMENT|
HOUSING_SQ_FT_PER_HEAD|MAX_STORM_STRUCTURE_DAMAGE_PCT|floodProtected|infrastructureAssetId|
layUpCoverActive`, then direct reads of `infrastructure-assets.ts` (100-180, 295-374, 740-890,
1100-1440, 1540-1740), `scenario.ts` (105-230, 760-828), `housing.ts` (215-404), `events.ts`
(360-410, 745-855, 1140-1219), `machinery-system.ts` (2340-2420, 2529-2608), `structures.ts`
(1-515), `machinery-logistics.ts` (1340-1560), `machinery-repair.ts` (380-590),
`structure-wear-night.ts`, `calibration.ts` where relevant.

Evidence-class summary for this pass: source-verified only; no committed-artifact,
runtime-probed or historical claims added.

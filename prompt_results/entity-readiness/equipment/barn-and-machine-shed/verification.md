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

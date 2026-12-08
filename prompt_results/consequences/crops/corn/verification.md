# Verification — `corn`

## Fixed evidence setup

- Seed `42` (shared brief). Prompt seed sweep 1/2/3: **not re-probed**.
- Ruleset `standard`; opening scenario "standard diversified farm"; observability `full`; livestock
  detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`.
- Horizon 365 days (730 for year-boundary claims).
- No `bun test`, lint, typecheck, `lat check`, full check chain or model provider was run. No
  dispatcher probe was authorized.

## What was verified (source-derived)

1. Catalog identity: `corn.json` GDD 10/30/1425, windows Apr 15–Jun 5 / Apr 25–May 20, harvest
   Sep 20–Nov 10, ceiling 220 bu/ac, 460¢/bu, 33,500 seeds/ac, 0.955 stand, N reference 148.
2. Seeding: `seed-populations.ts#SEED_BUSHEL_CROP` maps `corn → corn`; population band 25k–45k.
3. Planting: stand-occupied gate, seed-unit consistency, window warning, frost override
   (`registry-work-order-planting.ts:757-796`, `:1335-1490`).
4. Planting fitness: calibrated late tiers only, herbicide carryover, unharvested carryover,
   final-planting void (`crop-completion.ts:816-844`; `timing-curves.ts:433-450`, `:1019-1032`).
5. Growth: GDD/stage, vernalization gate (n/a for corn), daily quality product, kill gates
   (`agronomy.ts:1772-1929`; `phenology.ts:588-737`).
6. Harvest: mature/trafficable gates, no dated window for corn, moisture/delay loss, shatter,
   continuous-corn ceiling (`registry-work-order-harvest.ts:266-370`;
   `crop-completion-harvest.ts:357-608`).
7. Storage/sale/settlement: wet-holding Night pass (`market-system.ts:415`), mycotoxin and
   effective grade (`drying.ts:918-1064`), settlement ticket (`elevator.ts:916`), NAV
   (`scoring.ts:565-734`, `:777`).

## What could not be verified

- Runtime outcome of any scenario (no probe).
- Full alert coverage (gate 6) and every sale outlet (gate 8).
- Duplicate-completion idempotency and replay across the year boundary (gate 9/10).

## Queries used

`grep`/`read` over `src/farmbench/**/*.ts`, crop JSON catalogs, grain-handling JSON and `lat.md/`
(for example symbol searches for `continuousCornYieldFactor`, `UNHARVESTED_HISTORY_MARKERS`,
`withPlantingHistoryQuality`, `harvestDelayDays`, `CALIBRATED_PLANTING_WINDOWS`).

## Evidence-class summary

- source-verified: all findings C-01…C-06 and all matrix rows.
- committed-artifact: catalog magnitudes only.
- runtime-probed: none.
- historical: none available.

## Arithmetic checks

- Corn calibrated optimum: Jan DOY 110–125 → Apr 20–May 5 (source comment
  `timing-curves.ts:315-332`).
- Final planting day 151 (May 31) from `RMA_CROP_PROFILES.corn.finalPlantingDay`
  (`calibrated-finance.ts:134-147`).

## Enhancement pass

Re-verified against current source (seed 42, standard ruleset, 365-day horizon; runtime not
re-probed):

- `field-history.ts:669-685` (`withPlantingHistoryQuality`), `:694-698` (marker table),
  `:750-782` (`unharvestedCarryoverFitnessFactor`); `crop-completion.ts:821-833` - marker/carryover
  path unchanged and unreachable for corn (no yield-less history-row writer).
- `registry-work-order-harvest.ts:263-265` (zoned early return), `:326-370` (dated-window gate),
  `:629-635` (catalog-window warning) - the window gate and warning are whole-field only.
- `crop-completion.ts:1703-1713` (`terminate_crop`); `crop-zone-commit.ts:580-589` and
  `crop-zones.ts:835` (`abandonZone`) - termination is free on both paths.
- `yield.ts:46-58` (`consecutiveCornSeasons`) - streak is counted over the bounded history list.
- `timing-curves.ts:334-345`, `:433-450`, `:624-631`; `agronomy.ts:1904-1913`; `events.ts:531` -
  early tier absent, comment disagrees with both the 32 °C threshold and the 1-hot-day constant.

Could not re-verify: any runtime outcome, dispatcher success, or the zoned harvest settlement
end-to-end (no probe authorized).

Queries used: `grep`/`read` for `withPlantingHistoryQuality`, `UNHARVESTED_HISTORY_MARKERS`,
`unharvestedCarryoverFitnessFactor`, `withFieldHistory`, `terminate_crop`, `OUTSIDE_HARVEST_WINDOW`,
`datedHarvest`, `consecutiveCornSeasons`, `HEAT_DOME_REQUIRED_HOT_DAYS`, `FLOWERING_HEAT_RULES`,
`calibratedPlantingYieldFactor`, `dryBeanPodShatterLb`, `sclerotiniaTimingGrade`,
`ZONE_GDD_TARGETS`, `planHarvestFanout`, `harvestZone`.

Evidence-class summary: all enhancement claims source-verified; committed-artifact: catalog values
(`corn.json`); runtime-probed: none; historical: none relied on.

Note: the prompt's implementation-map files `lat.md/agent-readiness.md`,
`lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` do
not exist in the current tree (stale references); `lat.md/crops.md` and `lat.md/crop-operations.md`
were used instead.

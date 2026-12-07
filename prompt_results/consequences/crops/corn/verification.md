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

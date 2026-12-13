# Verification - corn

Runtime: **not re-probed**. No dispatcher probe, test, lint, typecheck, `lat check`
or provider was run. All checks are source-derived or committed-artifact.

## Run identity

Seed `1` (repeats `2`, `3` specified), ruleset `standard`, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for next-season claims). No seeded draws were
executed.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Catalog identity | `corn` GDD 10/30/1425, window Apr 15-Jun 5, optimum Apr 25-May 20, harvest Sep 20-Nov 10, 220 bu/ac, 460c/bu, flags row/stubble/storage | `catalog/data/crops/corn.json` |
| 2 | Calibrated planting window | corn optimum DOY 110-125, late tiers 131-140 (0.5%/day), 141+ (1.5%/day) | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` :334-... |
| 3 | Early planting | no early tier is accumulated | `timing-curves.ts#calibratedPlantingYieldFactor` :433-450 |
| 4 | Harvest window enforcement | only dry_bean/sugar_beet/year_offset crops | `registry-work-order-harvest.ts` :324-360 |
| 5 | Delay penalty after maturity | 0.3%/day plus shatter curve | `harvest-moisture.ts#moistureCoupledHarvestLossPct` :373-402; `crop-completion.ts#harvestDelayDays` :553-561 |
| 6 | Unharvested marker | corn absent | `field-history.ts#UNHARVESTED_HISTORY_MARKERS` :710-714 |
| 7 | Planting-history writer | no production caller | `field-history.ts#withPlantingHistoryQuality` :685 |
| 8 | Continuous-corn penalty | 5/10/15% at 2/3/4+ seasons | `yield.ts#continuousCornYieldFactor` :341-355 |
| 9 | Water-stress Ky | corn overall 1.3, VT_R1 1.5 | `yield.ts#WATER_STRESS_KY` :195-217 |
| 10 | corn_early alias in Ky | maps to corn | `yield.ts#waterStressCropIdFor` :222-246 |
| 11 | Heat-dome hot days | 5 | `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` :536 |
| 12 | Sale pricing is one authority | quote + consumption gate | `market-sale-paths.ts#settledLotPriceCents`; `markets.ts#spotQuoteForLot` |

## Replay and year-boundary assertions

- Harvest summaries are keyed `fieldId:cropId:yearIndex` and aggregate instead of
  duplicating; invariants reconcile `netCents`.
- A repeated work-order completion cannot re-post seed or crop effects (order-id
  guarded).
- A mature unharvested stand persists across day 365 with its stand and soil state;
  it does not become a phantom cash crop. Because no history row is written, the
  next-season marker and continuous-corn count do not see it (C-01/C-04).

## Explicit non-reprobed statements

- 365/730-day stand, yield, moisture, pest and spoilage trajectories are
  source-derived only.
- Catalog magnitudes carry `confidence: low` provenance and are estimates.
- Weather-driven frost/drought outcomes were not sampled.

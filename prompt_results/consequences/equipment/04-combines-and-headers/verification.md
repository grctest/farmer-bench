# Verification

## Fixed evidence setup

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 stored-lot). **Not re-probed.**

## Source checks

- `src/farmbench/catalog/data/equipment.json`: `combine_class7` (4 ac/h, 32 L/h,
  350 bu, 500 L), `combine_class9` (7 ac/h, 45 L/h, 420 bu, 700 L, T2, 35-day),
  `grain_header_20ft` (combine mount, 6.1 m, 8 kph, crop scope soybean/wheat/oats/
  barley/canola/dry_bean), `corn_header_8row` (corn/corn_early/sorghum/sunflower).
  Starting fleet has class7 and both headers.
- `src/farmbench/engine/harvest.ts:340-569`: combine loss from settings, header
  mismatch constants/outcome/order refusal, rock ingestion constants/outcome,
  harvest downtime.
- `src/farmbench/engine/machinery.ts:1612-1681`: combine setting windows,
  rotor loss, cracked-grain dockage.
- `src/farmbench/engine/machinery-system.ts:1449-1549`: `applyCombineLoss` guard,
  once-application.
- `src/farmbench/engine/harvest-moisture.ts:30,373`: moisture estimate and
  moisture-coupled loss.

## Queries (rg)

- `headerMismatchAtOrder|headerMismatchOutcome|combineLossFromSettings|hasCombineLossApplied|harvestToInventory|rockIngestionOutcome|applyHarvestDowntime|estimateFieldHarvestMoisturePct|moistureCoupledHarvestLossPct|HEADER_MISMATCH_LOSS_PCT|HEADER_MISMATCH_DOCKAGE_RATE|ROCK_INGESTION_DAMAGE_CENTS|ROCK_INGESTION_DOWNTIME_DAYS`

## Evidence summary

| Claim | Class |
|---|---|
| Catalog rows | source-verified |
| Settings loss applied once | source-verified |
| Header refusal at order | source-verified |
| Rock damage/downtime pricing | source-verified |
| Rock presence wiring | unverified |
| Buyer refusal | unverified |

## Explicit non-re-probed

No tests, lint, typecheck, `lat check`, full checks, providers or dispatcher probe.

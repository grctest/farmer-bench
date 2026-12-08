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

## Enhancement pass

Re-verified against current `src/farmbench` (runtime not re-probed; recorded
identity seed 42 / standard / "standard diversified farm" / 365 days was not
executed):

- **FB-EQ04-01 invalidated** - settlement applies base rotor loss for an overdue
  combine even without settings (`crop-completion-harvest.ts:802-816`), reduces
  the lot (`:846-850`, `:1319`), stamps `combineLossApplied: true` (`:1324`),
  appends it (`:1552-1557`) and notifies (`:1595-1610`); `machinery-system.ts:1521`
  then skips it. The cited guard exists (`:1466-1472`) but is downstream-dead.
- **FB-EQ04-02 invalidated** - `mismatchOverride` writes `headerMismatch: true`
  (`registry-work-order-harvest.ts:405-441`, `:507`), the capability gate allows
  binding when acknowledged (`machine-capability.ts:838`, `:911`), and the
  mismatch is priced (`harvest.ts:843-844`). The branch is reachable by design.
- **FB-EQ04-03 invalidated** - `rockPresent` is derived from
  `(field.stoneLoad ?? 0) > 0` at `crop-completion-harvest.ts:863`, with stone
  damage probability at `:268` and the trap suppression at `harvest.ts:517-528`.

Could not re-verify: buyer refusal across all grain outlets, shared hauling
starvation when the tank fills, runtime at seeds 1/2/3.

Queries used: `rockPresent|rockIngestionOutcome|stoneDamageProbability|isStoneSensitiveCrop`,
`headerMismatchAtOrder|headerMismatchOutcome|effectHeaderMismatch|headerMismatch`,
`mismatchAcknowledged|acknowledgeHeaderMismatch|headerMismatchAcknowledged`,
`function applyCombineLoss|calibrationDays === undefined|combineSettings === undefined|COMBINE_SETTINGS_LOSS`.

Evidence classes: all enhancement claims source-verified with file:line; runtime
stays not re-probed.

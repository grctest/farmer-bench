# Verification - dairy cow and milk

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`,
detail `individual`); observability `full`; detail `herd`; perturbation `baseline`; difficulty
`standard`; stance `pragmatist`; horizon 365 (730 carry-over). No runtime probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`,
  `#lactationCurveFraction`, `#nextTankTempC`, `#tankDumpShare`, `#headWeightedTankTempC`,
  `#bulkTankObservation`, `#bulkTankOccupancyLitres`, `#milkOutletBlock`,
  `#milkSpoilageShare`, `#milkSccDiscountFactor`, `#mastitisRiskFromMissedMilking`,
  `#mastitisRiskFromBedding`, `#shouldDryOff`, `#rebreedingStatus`, `#milkSettlementValueCents`.
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (lactation/SCC/mastitis/tank).
- `src/farmbench/engine/livestock-reportable.ts#applyDairyHpaiMilkHold`, `#milkHoldStatus`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (milk block,
  dump share, spoilage).
- `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (dairy branch).
- `src/farmbench/catalog/data/animals/animals.json` `dairy_cow` row (committed-artifact).

## Replay / year-boundary assertions

- SCC, mastitis, withdrawal, hold ticks, tank temperature and dump stamps are not cleared at
  day 365.
- Calving resets lactation-day/SCC/mastitis as a biological event (not a boundary bypass).
- Dump and hold stamps are read at sale from persisted state, not caller arguments.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.

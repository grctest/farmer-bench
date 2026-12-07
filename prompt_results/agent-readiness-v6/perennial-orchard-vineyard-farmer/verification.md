# Verification

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## What was verified

- Named symbols exist: `perennialBlockToolEntries`, `PERENNIAL_PROFILES`,
  `TRAINING_SYSTEM_FACTORS`, `establishBlock`, `perennialBlockValueCents`,
  `pruneBlock`, `thinFruit`, `perennialBlockAlerts`, `recordBlockYield`,
  `harvestBlock`, `perennialBlockFactor`, `sellPerennialFruitLot`, `removeBlock`,
  `perennialStandValueCents`, `perennialPaybackAlerts`, `PerennialBlockState`.
- Read `perennial-blocks.ts` profiles (85-171), establishment/value (246-340),
  harvest (849-990), sale (992-1100), exit (1192-1272), factor (1274-1290).
- Read `perennial-blocks.ts` registry (137-256, 473-582).
- Confirmed `harvestBlock` juvenile gate arithmetic and `PERENNIAL_PROFILES`
  bearing ages → four crops unreachable in-year.

## What was not verified

- No dispatcher probe, no `bun test`, no check chain, no model provider, no lat CLI.
- No 365-day run; no seed-42 economic outcome.
- Prune/thin cost arithmetic, biennial quality factor and NAV bucket reconciliation
  were read at the cited symbols but not executed.

## rg / grep queries used

- `perennialBlockToolEntries|PERENNIAL_PROFILES|TRAINING_SYSTEM_FACTORS|establishBlock|perennialBlockValueCents|pruneBlock|thinFruit|perennialBlockAlerts|recordBlockYield|harvestBlock|perennialBlockFactor|sellPerennialFruitLot|removeBlock|perennialStandValueCents|perennialPaybackAlerts|PerennialBlockState`
- `paybackBeyondHorizon|yearsToBearing|firstHarvest`

## Evidence summary

- source-verified: 1 High finding (F17-A) plus all stage wiring.
- committed-artifact: none consulted.
- runtime-probed: none.
- historical: prior note F17-01 treated as a lead and re-confirmed from source.

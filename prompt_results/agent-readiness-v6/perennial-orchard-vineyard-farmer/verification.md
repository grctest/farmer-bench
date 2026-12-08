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

## Enhancement pass

Re-verified (source-verified, no runtime):

- F17-A juvenile-gate arithmetic: `perennial-blocks.ts:85-171` (bearing ages 4/3/3/5/1), `:863-864` (`age = yearIndex - establishedYearIndex + 1`, `NOT_BEARING` while `age < bearingAgeYears`), `engine/clock.ts:76-78` (`initialClock` is year 0), `engine/state/opening-scenarios.ts:71-81` (canonical opening keeps the clock). One 365-day season plays only year 0, so woody blocks are age 1 throughout. Confirmed.
- F17-02: `recordBlockYield` (`perennial-blocks.ts:560-600`) excludes `advisory`/`skipped` entries from the biennial mean; the registry validates `[0,1]` (`tools/registry/perennial-blocks.ts:403-431`). Confirmed resolved.
- Pre-commitment disclosure: `get_perennial_profiles` already returns `noMonetizationPath` and `inHorizonSaleOutlet` (`tools/registry/perennial-blocks.ts:495-497`); `get_perennial_status` returns `paybackBeyondHorizon` and a warning (`:556-572`); `establish_perennial_block` accepts `dry_run` through `withDryRunEntries` (`tools/registry.ts:590-594`).
- New: `costVsRealizableValue` is realizable minus salvage but the warning says "minus establishment cost" (`tools/registry/perennial-blocks.ts:548-555`, `:570`).
- New: `perennialBlockView.nextTool` ignores `yearsToBearing` (`engine/perennial-blocks.ts:1348-1366`).

Stale references found and fixed: `stage-7-profit-boundary.md` cited `perennial-blocks.ts#perennialBlockStatus` (1334-1354); that symbol does not exist. Current owner is `perennialBlockView` (`engine/perennial-blocks.ts:1327-1367`) plus `get_perennial_status` (`tools/registry/perennial-blocks.ts:518-587`). The stage doc was corrected; the stage verdict is unchanged.

Could not be re-verified: any runtime harvest/sale/exit outcome, seed-42 profitability, and dispatcher acceptance - no probe was authorized. Prune/thin cost arithmetic and the biennial quality factor were read but not executed.

Queries used: `perennialBlockStatus`, `perennialBlockView`, `costVsRealizableValue`, `paybackBeyondHorizon`, `perennialPaybackAlerts`, `harvestBlock`, `PERENNIAL_PROFILES`, `withDryRunEntries`, `toolAcceptsDryRun`, `initialClock`, `buildOpeningState`.

Evidence-class summary: source-verified 1 High + 2 Low; committed-artifact 0; runtime-probed 0; historical 0 (F17-01 lead re-derived).

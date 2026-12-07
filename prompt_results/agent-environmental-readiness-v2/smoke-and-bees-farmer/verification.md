# Verification - smoke and bees

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified (source-verified)

- `workWindowForDay` draws a 0-100 smoke index and `assessWorkWindow` closes at 55
  (`src/farmbench/engine/work-windows.ts:105`, `:214`).
- The `wildfire_smoke` event raises the cached smoke index
  (`src/farmbench/engine/events.ts:995`).
- The apiary tick passes smoke to `forageIndex` and to the taint settlement
  (`src/farmbench/engine/bees.ts:1206`, `:1385`).
- `smokeForageFactor` and `smokeHoneyTaintRisk` are live
  (`src/farmbench/engine/apiary-quality.ts:62`, `:78`), and taint lowers the honey grade (`:160`).
- `recordBinEntry` marks `smoke_damaged` on grain dust hazards
  (`src/farmbench/engine/bin-entry.ts:374`).
- Apiary direct actions are not work-window gated (no `workWindowGate` call in
  `registry-livestock-bees.ts` or `registry-apiary-harvest.ts`) (F40-1).
- `get_apiary_quality` forage omits smoke (`foundation.ts:781`) while it publishes `smokeTaintPct`
  (`:836`).

## What was not verified

- Realised smoke days for seed 42 and the resulting honey loss or profit.
- Whether the event-raised smoke index survives a Night work-window refresh in every ordering.

## Search queries used

- `rg smoke_damaged|smokeTaintPct|smokeIndex` in `src/farmbench/engine`
- `rg workWindowGateForOrder|workWindowGate|assessWorkWindow` in `src/farmbench`
- `rg SMOKE_RESTRICT_INDEX|SMOKE_TAINT_ONSET_INDEX|SMOKE_FORAGE_ONSET_INDEX` in `src/farmbench`

## Evidence summary

Seven stage matrices, five findings, all source-verified. Counts: Critical 0, High 0, Medium 2,
Low 3.

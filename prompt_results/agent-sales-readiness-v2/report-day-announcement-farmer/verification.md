# Verification — report-day-announcement farmer

## Fixed evidence setup

- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

- `market-rhythm.ts:17-32` `MARKET_REPORTS` (four days/bands).
- `market-rhythm.ts:60-68` `reportStepBps` symmetric bounded step.
- `market-rhythm.ts:71-80` `enableMarketRhythm`.
- `market-rhythm.ts:83-138` `advanceMarketRhythmNight` (writes `pricesCents` only).
- `market-rhythm.ts:185-207` `marketRhythmAlerts`.
- `market-rhythm.ts:46-283` `manage_markets` tool (enable/calendar/bid/weight).
- `finance-system.ts:199` live Night caller; `systems.ts:216` registration.
- `dispatcher.ts:386-392` `createSession` stamps rhythm and `entryPath`.
- `markets.ts:534`, `566-571` `stepMarketPrices` recomputes from `basePricesCents`.
- `market-system.ts:341-347` evening close.
- `markets-tool-sell-spot.ts:247-259`, `266-270` rejection + engine quote.

## What could not be verified

- Actual seed-42 report draws and resulting closes (no runtime probe).
- Whether a same-phase sale observes the report bump (ordering not traced to a run).

## Queries used

- `rg "advanceMarketRhythmNight|enableMarketRhythm|cashBidCents|weightClassAdvice|marketRhythmAlerts" src`
- `rg "createMarketSystem|createFinanceSystem|createEventSystem|systems.push" src/farmbench/engine/systems.ts`
- reads of `market-rhythm.ts`, `markets.ts`, `market-system.ts`, `finance-system.ts`, `dispatcher.ts`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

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

## Enhancement pass

Re-verified all five findings against the current tree. No runtime probe (no dispatcher probe
authorized); the seed-42 setup is kept as historical context only.

What was re-verified (source-verified):

- `MARKET_REPORTS` four entries and bands (`market-rhythm.ts:17-32`); `reportStepBps` default
  200 (`:60-68`); `enableMarketRhythm` (`:71-80`); `advanceMarketRhythmNight` writes
  `pricesCents` only and records a close (`:83-138`); alerts (`:185-207`).
- `stepMarketPrices` reads `basePricesCents ?? pricesCents` and rewrites both, evening only
  (`markets.ts:511-514`, `:534`, `:566-571`).
- Night caller (`finance-system.ts:152`, `:199`); evening market step (`market-system.ts:341-347`).
- `recordMarketClose` replaces the same year/day record (`markets.ts:78-94`) for `NEW-01`.

Corrections: `F02-1` High -> Medium (the step survives a full day and is capturable), `F02-5`
Medium -> Low (documentation gap). `F02-4` invalidated: the filter and the message use the same
year-anchored difference (`market-rhythm.ts:193-204`).

Could not verify: the actual seed-42 report draws and the resulting closes (no runtime probe).

Queries used: `grep` for `MARKET_REPORTS|reportStepBps|advanceMarketRhythmNight|marketRhythmAlerts`,
`recordMarketClose|MARKET_CLOSE_HISTORY_LIMIT`, `stepMarketPrices`, `createMarketState`,
`cattle|hog`, `delivery_slots`; direct reads of `market-rhythm.ts`, `markets.ts`,
`market-system.ts`, `finance-system.ts`, `market-channels.ts`, `lat.md/events-markets.md`.

Enhancement dispositions: confirmed 2, corrected 2, invalidated 1, superseded 0, needs-runtime 0,
new 1. Evidence classes: source-verified 6, committed-artifact 0, runtime-probed 0,
historical 0.

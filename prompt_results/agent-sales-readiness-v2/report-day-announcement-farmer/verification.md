# Verification - report-day-announcement farmer

## Fixed evidence setup

- Seed: `42` (the prompt suggests `--seed 1`; `42` is used for batch consistency)
- Ruleset: `realism_v1`
- Opening scenario: canonical standard opening
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model provider or test suite was run.

## Verified (source-verified)

- `MARKET_REPORTS` has exactly four fixed reports (days 90/190/210/250, bands 90/120/140/180 bps, named crops) - `market-rhythm.ts:21-36`.
- `reportStepBps` is a seeded, band-bounded, stateless draw on the isolated `markets.report` stream, with the band resolved from the report table - `market-rhythm.ts:71-86`.
- `advanceMarketRhythmOnce` is called at Night from `finance-system.ts:199`, applies each report once per year, scales both `pricesCents` and `basePricesCents`, records a close and emits a capped stable notice - `market-rhythm.ts:195-265`.
- `enableMarketRhythm` is a public tool action (`manage_markets action=enable`) and is stamped by `createSession` (`dispatcher.ts:403`), so agent sessions have rhythm on by default; raw runs do not.
- `marketRhythmStatus` and `marketRhythmAlerts` are published through `get_input_market` and the observation alert tail.
- The spot and elevator sale paths reject caller price arguments and settle at the engine quote - `markets-tool-sell-spot.ts:249-260`; `markets.ts:1015-1038`.
- Open Low items: post-close timing (F02-2), notice content (F02-5), close-history overwrite (NEW-01), uncalibrated/unsorted schedule (RD-04), status not on `manage_markets` (RD-05).
- Resolved since the prior run: F02-1 (base prices now bumped) and F02-3 (band resolution).

## Not verified

- Realized seed-42 report-day proceeds and NAV effect over 365 days.
- Whether an agent actually times a sale after a favorable step in a live session (source path only).

## Queries used

- grep: `advanceMarketRhythmNight|enableMarketRhythm|marketRhythmStatus|marketRhythmAlerts` across `src/farmbench`.
- grep: `manage_markets|weightKg` in the schema fallbacks.
- Direct reads: `market-rhythm.ts` (full), `tools/registry/market-rhythm.ts` (40-275), `finance-system.ts` (175-215), `dispatcher.ts` (385-415), `observe-views.ts` (4410-4430, 4740-4765), `marketing-plan.ts` (120-155), `markets.ts` (300-679), `market-system.ts` (430-535), `observe.ts` (`get_market_prices`).

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: the prior run's finding ids were read and every disposition re-derived from current source (F02-1/F02-3 resolved, F02-2/F02-5/NEW-01 confirmed, F02-4 still invalidated, RD-04/RD-05 new).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Fully functional**. Economic result: **Not verifiable** from source alone.

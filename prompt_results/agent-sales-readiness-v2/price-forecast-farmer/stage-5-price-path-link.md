# Stage 5 - Price path link

Does `stepMarketPrices` produce the close that the forecast is supposed to
predict?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Evening step | phase-gated to `evening`, once per day (`lastClose` guard) | `src/farmbench/engine/markets.ts:574-589` |
| Seeded path | mean-reverting deviation with common + crop shocks from the run seed | `src/farmbench/engine/markets.ts:590-645` |
| Close record | `pricesCents`/`basePricesCents`/`lastClose` written together | `src/farmbench/engine/markets.ts:644-646` |
| History | `recordMarketClose` appends `{yearIndex, day, pricesCents}` | `src/farmbench/engine/markets.ts:79-95` |
| Night caller | market system steps in evening and records the close | `src/farmbench/engine/market-system.ts:473-522` |
| Rhythm caller | report-driven close also records history | `src/farmbench/engine/market-rhythm.ts:234-237` |
| Retention | `MARKET_CLOSE_HISTORY_LIMIT` 3650 | `src/farmbench/engine/markets.ts:36-37`, `:93` |

## Trace

The price forecast targets `(subjectId, targetYearIndex, targetDay)` and the
resolver looks up the recorded close for exactly that day. The close is
produced by the same seeded path the rest of the game sees, so a forecast is
predicting a real, deterministic series. The 3650-day retention covers ten
years, so a within-horizon forecast cannot age out of history.

Replay fallback (`marketClosesForDay`, `:58-84`) can recompute a close from
the seed when history is missing, but it is opt-in (`allowReplayFallback`) and
the tools pass the default `false`, so unrecorded days stay unverifiable
rather than being guessed.

## What works

- Real evening close, bounded history, no caller price.
- The forecast target and the close record use the same day key.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.

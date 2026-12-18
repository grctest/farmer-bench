# Stage 5 — Timing

**Stage verdict: Partially functional.** Opt-in, Night application, once-per-year markers, report notices and alert windows are live and correctly wired. However, the report repricing decays under the engine's 12%/day mean reversion, so the "persistent repricing" intent is not what the code delivers; the usable timing window is short but still positive. [source-verified]

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `manage_markets action=enable` — one registry entry, phase `'M/A/E'`, domain `markets`. | `registry/market-rhythm.ts#44–69` | source-verified |
| Schema | Generated closed keys include `action`, `crop`, `cropId`, `weightKg`, `species` + common aliases. | `input-schema-fallbacks.json#manage_markets` | source-verified |
| Reachable | No prerequisite. `createSession` stamps the seam on every provider session, recording `marketRhythmEnabledBy='createSession'`; a raw run can also opt in with the tool. | `runner/dispatcher.ts#418–424`; `market-rhythm.ts#183–192` | source-verified |
| Executed | Night composer calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` when `completedClock.phase === 'night'`; `completedClock` is the phase/day just completed, so a report's day-X step is applied on the night of day X. | `engine/finance-system.ts#138–142,187`; `engine/tick.ts#94–104` | source-verified |
| Effective | `reportStepBps` draws a symmetric bounded step on `markets.report`; `advanceMarketRhythmNight` applies it to both `pricesCents` and `basePricesCents`, records a close, and stamps `appliedReports` `id@yearIndex` and `appliedReportBps`. | `engine/market-rhythm.ts#71–86,195–265` | source-verified |
| Observable | Alerts up to 7 days ahead only when opted in (`marketRhythmAlerts`); one stable `NOTICE-MARKET-REPORT-<id>-<year>` per report, capped at 24 market notices/day; `get_input_market` exposes `marketStatus.rhythm` via `marketRhythmStatus`. | `market-rhythm.ts#108–133,152–180,312–334`; `registry/markets.ts#2073` | source-verified |
| Settled/durable | Once-per-year marker prevents duplicate application; `appendBoundedMarketNotices` dedupes by id; replay of the same Night cannot mint a second step. | `market-rhythm.ts#200–206,238–264` | source-verified |
| Repeatable | Four reports: planting intentions day 90 (90 bps), crop progress 190 (120 bps), supply/demand 250 (180 bps), livestock-on-feed 210 (140 bps). Re-derives `nextReport` from persisted seam. | `market-rhythm.ts#21–36,152–180` | source-verified |

## Complete trace

| Public tool / action | `manage_markets action=enable`; Night `advanceMarketRhythmNight`; `stepMarketPrices`; `seasonalMarketFactor`. |
|---|---|
| Exact schema | `manage_markets` generated keys as above. |
| Registration & availability | Phase `'M/A/E'`; auto-stamped in `createSession`; no capacity/cash gate. |
| Handler | `market-rhythm.ts#64–69` (enable). |
| Engine mutation | `extendedSystems.marketRhythm = {appliedReports: []}`; Night mutates `market.pricesCents`, `market.basePricesCents`, `market.closeHistory`, notices, `appliedReports`, `appliedReportBps`. |
| Scheduler/Night caller | `engine/finance-system.ts#187` (live); `engine/tick.ts#94–104` supplies `completedClock`. |
| Persisted state & invariants | `MarketRhythmState` seam; market state invariants; notice id stability. |
| Observation/alert | `marketRhythmAlerts`, `NOTICE-MARKET-REPORT-*`, `marketRhythmStatus` in `get_input_market`. |
| Ledger/NAV settlement | No direct posting; changed market price feeds `sell_spot`/`settle_elevator` quotes and therefore cash/NAV at sale. |
| Evidence class | source-verified (static). Runtime not re-probed. |

## Arithmetic note (source-verified)

`stepMarketPrices` computes `priorDeviation = log(price / (profile.basePriceCents × seasonal(lastClose.day)))` and then `deviation = (1 − 0.12) × priorDeviation + shocks` (`engine/markets.ts#604–634`; `DAILY_MEAN_REVERSION = 0.12` at line 478). Because the report step moves `basePricesCents` but **not** `profile.basePriceCents`, the step enters the deviation term and decays ~12% per evening close (half-life ≈ 5.4 days). A 180 bps report step is therefore a decaying shock, not a permanent base shift. `events-markets.md#Market report rhythm` describes it as a "persistent repricing, not a one-day overlay"; the code delivers a multi-day but decaying step. The timing window remains actionable for roughly a week after the report. [source-verified (arithmetic)]

## Findings in this stage

- **PFM-13 (Medium)** — report step decays rather than persisting; document/code mismatch with an observable timing consequence. See `findings-and-fixes.md`.

## Explicitly verified non-findings

- Opt-in is real for raw runs and automatic for sessions; both entry paths share `enableMarketRhythm`. [source-verified]
- `appliedReports id@yearIndex` provides once-per-year application, and `cashBidCents`/`supplyShockReadContext` are explicitly advisory, not settlement authorities. [source-verified]
- Report-day closes are the authoritative close recorded by `recordMarketClose`, so a forecast targeting a report day is scored against the post-step price. [source-verified]

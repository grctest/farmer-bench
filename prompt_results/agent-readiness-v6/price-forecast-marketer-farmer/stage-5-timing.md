# Stage 5 — Timing

Goal: verify the opt-in report-day rhythm, once-per-year report application, report/crop mapping, shocks, competitor effects, and pre-sale alerts.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_markets action=enable|calendar` (order 114.0) is the public entry; there is no separate "enable" tool. Night machinery is internal (`advanceMarketRhythmNight`). `source-verified`. |
| Reachable | pass | `manage_markets` is available anytime in M/A/E; the rhythm seam is written to `extendedSystems.marketRhythm`. `source-verified`. Also note: **`createSession` stamps the seam automatically** unless `options.disableMarketRhythm === true`, so a normal provider session always has report days on. |
| Executed | pass (source path) | `createFinanceSystem` calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` in the night phase, after `advanceAdviceNight`; it mutates prices/base prices once per due report. `source-verified`. |
| Effective | pass | each due report applies a bounded seeded step (`reportStepBps` within its published band) once per `id@yearIndex`, to the specifically mapped crops, moving both `pricesCents` and `basePricesCents` so the next evening `stepMarketPrices` does not discard it. `source-verified`. |
| Observable / recoverable | pass | `marketRhythmStatus` reports `enabled` (persisted seam, never a default), `appliedReports`, `nextReport`; `marketRhythmAlerts` emits a ≤7-day warning when opted in and is merged into `buildObservation`; each due report appends one stable `NOTICE-MARKET-REPORT-<report>-<year>` notice; per-day market notices are capped at 24. `source-verified`. |
| Settled / durable | pass | `appliedReports` and `appliedReportBps` are persisted on `extendedSystems.marketRhythm`; a replay of the same night cannot re-apply a report; the report repricing persists across the next close because `basePricesCents` moves with it. `source-verified`. |
| Repeatable / economical | partial | free to enable. Because `createSession` enables it by default, the "opt-in" decision is effectively not taken by the agent in a session run. `source-verified`. |

## Trace

### `manage_markets action=enable` and `advanceMarketRhythmNight`

| Field | Detail |
|---|---|
| Handler (`enable`) | `market-rhythm.ts#marketRhythmToolEntries` → `enableMarketRhythm(state)`: no-op if `extendedSystems.marketRhythm` exists; otherwise stamps `{ appliedReports: [] }`. Returns `{enabled:true}`. No cost, no validation beyond an action string. |
| Session stamp | `src/farmbench/runner/dispatcher.ts#createSession` calls `enableMarketRhythm` when `options.disableMarketRhythm !== true`, recording `marketRhythmEnabledBy: 'preexisting'|'createSession'`. |
| Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` → `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` (line ~185). The market system runs *before* finance in `systems.ts`, so the day's evening close is already in `closeHistory` when the report runs. |
| `advanceMarketRhythmNight` | No-op when seam absent or no report's `day === clock.day`; for each due report: `reportStepBps(seed, id, day, bandBps)`; `bpsByCrop` sums steps per mapped crop; `pricesCents` and `basePricesCents` are each scaled by `(1 + bps/10000)` rounded ≥1; a close row is written only if the day has none (so the day's recorded close remains the **pre-report** close that forecast calibration scores); `appliedReports` appends `id@yearIndex`; `appliedReportBps` records the step; one `NOTICE-MARKET-REPORT-...` per report via `appendBoundedMarketNotices`. |
| Report catalogue | `MARKET_REPORTS`: planting_intentions (day 90, 90 bps, corn/soybean); crop_progress (day 190, 120 bps, corn/soybean); supply_demand (day 250, 180 bps, corn/soybean/wheat); livestock_on_feed (day 210, 140 bps, cattle/hog). |
| `reportStepBps` | Symmetric draw in the report band: `round((uniform(seed,'markets.report',day,'report:<id>',0) - 0.5) * 2 * band)`. Never caller-supplied; unknown report with no band throws `RangeError`. |
| `marketRhythmAlerts` | Only when seam is enabled; for unapplied reports within 7 calendar days (`due - now <= 7 && >= 0`), yields `marketrhythm:<id>` low-severity alerts. Merged into observation via `observe-views.ts`. |
| Persisted state | `extendedSystems.marketRhythm.{appliedReports, appliedReportBps}`; `market.pricesCents`, `market.basePricesCents`, `market.closeHistory`; `notices`. |
| Invariants | report ids are bounded by `MARKET_NOTICE_DAILY_LIMIT`; `appliedReports` grows by ≤4 per year; `assertMarketState` bounds `closeHistory` at `MARKET_CLOSE_HISTORY_LIMIT` (3650). |
| Evidence | `source-verified`. |

### `stepMarketPrices` and `seasonalMarketFactor`

| Field | Detail |
|---|---|
| `stepMarketPrices` | `src/farmbench/engine/markets.ts`: returns state unchanged unless `phase === 'evening'`; idempotent within a day via `lastClose`; seeds `commonShock` on the `markets` stream and `cropShock` per crop; mean-reverts (0.12/day) the log deviation from `basePriceCents × seasonalMarketFactor(crop, day)`; `next = round(target * exp(deviation - σ²/2))` ≥1; sets `basePricesCents = next` and `lastClose`. |
| `seasonalMarketFactor` | 365-day circular Gaussian pulses: +4% pre-harvest premium (σ=45 days around `preHarvestPeakDay`) and −10% harvest discount (σ=36 days around `harvestPeakDay`) from `DEFAULT_PRICE_PROFILES`; unknown crop throws; day must be 1..365. |
| Event spikes | `createMarketSystem` applies an event `spikeMultiplier` to the **unshocked** `basePricesCents` close only, so spikes do not compound into the mean-reverting deviation. |
| Live caller | `src/farmbench/engine/market-system.ts` evening step (`createMarketSystem` run) → `stepMarketPrices`, then `recordMarketClose`. |
| Evidence | `source-verified`. |

### Shocks and competitors

| Item | Detail |
|---|---|
| Supply shocks | `supplyShockPriceMultiplier` multiplies active shock multipliers (clamped ≥1) for the affected input category/SKU; `supplyShockRationingPct` takes the tightest cap; `rationedSupplyQuantity` recovers 50% when substitutes exist. `supplyShockReadContext` explicitly reports `salePriceEffect: 'none'` — shocks price/ration **inputs**, not crop sale quotes. `source-verified`. |
| Competitors | `createCompetitorSystem` advances deterministic NPC rows (`competitorJitter` from a canonical hash); `competitorQueueBuForDay` feeds `schedule_delivery`'s capacity check (shared elevator), so NPC occupancy can produce `SLOT_FULL`; `publicCompetitorRows` is a copied read. Competitors do not directly move the farm's spot quote. `source-verified`. |
| Evidence | `source-verified`. |

## Gaps / notes

- **Opt-in semantics:** in a normal provider session the rhythm is always enabled by `createSession`; the agent's `manage_markets enable` call is only meaningful for raw runs. This is documented in `lat.md/events-markets.md` but means the persona does not actually make an opt-in decision.
- Report steps apply at Night of the report day (after that day's evening close), so their price effect is first visible on the **next** day; "selling into strength on a report day" is therefore a next-day effect, not same-day.
- No fixed-seed lane exercises report-day timing (PFM-08).

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| Opt-in (`enable`) and persisted seam read | yes | source-verified |
| Once-per-year report application | yes (`id@yearIndex`) | source-verified |
| Report/crop mapping | yes (`MARKET_REPORTS`) | source-verified |
| Report step bounded and seeded | yes (`reportStepBps`) | source-verified |
| Shocks affect sale price | no — input cost only | source-verified |
| Competitor effect on sale path | queue/slot occupancy only | source-verified |
| Alerts before sale | yes (≤7 days, observation) | source-verified |
| Runtime behaviour | not re-probed | — |

## Post-remediation status (2026-12-31)

PFM-08 is implemented and verified: the `v6-price-forecast-timing-farmer` lane now runs real `manage_markets`/`submit_forecast`/report-day advance/`sell_spot` steps with accurate-vs-inaccurate arms and produces a positive fixed-seed NAV delta; `forecast.calibration` is a runtime reprobe seam.


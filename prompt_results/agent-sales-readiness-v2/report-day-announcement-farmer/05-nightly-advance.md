# 5. Nightly advance

**Question:** does `advanceMarketRhythmNight` have a live caller during the 365-day loop, or is rhythm state optional and off by default?

## Verdict

**Works.** `advanceMarketRhythmNight` is called unconditionally from the Night pass in `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:185`). Every session (`createSession`) stamps the seam, so a standard 365-day run does apply all four reports. The seam is still optional at the raw engine boundary (`createRun` state without a session), where it is absent by design.

## Live caller chain (source-verified)

1. `createSession` (`src/farmbench/runner/dispatcher.ts:416-477`) calls `enableMarketRhythm` unless explicitly opted out.
2. The tick runs the 16 systems in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26-43`): `markets` (index 10) then `finance` (index 13).
3. `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:128`) returns a `TickSystem` whose `run` returns early unless `context.completedClock.phase === 'night'`; at line 185 it calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)`.
4. `advanceMarketRhythmNight` (`src/farmbench/engine/market-rhythm.ts:209-320`) finds due reports for `clock.day` not already in `appliedReports`, draws each step, updates `pricesCents` and `basePricesCents`, records the `appliedReports`/`appliedReportBps` markers and appends the stable notice.

## Night ordering and persistence

- The evening close runs at the evening→night transition in the `markets` system (`createMarketSystem`); the report is applied later in the same simulated night by `finance`. The day's close-history row therefore keeps the pre-report close (the code comment at `market-rhythm.ts:247-266` says so explicitly), and the repricing is persistent through `pricesCents`/`basePricesCents`.
- On the next evening, `stepMarketPrices` (`src/farmbench/engine/markets.ts:582-640`) reads `basePricesCents` as its prior price, re-derives the close, and carries the report shift into the mean-reverting deviation (`DAILY_MEAN_REVERSION`). The report therefore decays over later closes rather than being a one-day overlay.
- `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:577`) runs in the `markets` night pass before the finance report step, so a resting order on the report day fills at the pre-report quote; the report is visible the next day.

## Fixed-seed probe (`--seed 1`)

`probe-report-calendar-365.ts` ran the real `createFinanceSystem` night pass for days 1–365, with the appropriate `completedClock` per night:

```json
"financeNight365": {
  "appliedReports": ["planting_intentions@0", "crop_progress@0", "livestock_on_feed@0", "supply_demand@0"],
  "appliedReportBps": {"planting_intentions@0": -30, "crop_progress@0": -34, "livestock_on_feed@0": -83, "supply_demand@0": -91},
  "noticeIds": ["NOTICE-MARKET-REPORT-planting_intentions-0", "NOTICE-MARKET-REPORT-crop_progress-0", "NOTICE-MARKET-REPORT-livestock_on_feed-0", "NOTICE-MARKET-REPORT-supply_demand-0"]
}
```

The same loop over a raw state without the seam applied zero reports (`noRhythmNight365.appliedReports: []`). In the dispatcher probe, the day-90 night tick moved corn 470 → 469 and set `appliedReports: ["planting_intentions@0"]` **during the normal `end_phase` tool path** — the caller is live in the 365-day loop, not just in a unit test.

## Evidence class

`runtime-probed` (seed 1 365-night finance loop and dispatcher night tick) + `source-verified` (caller chain, system order, persistence).

# Stage 5 - Nightly advance: does `advanceMarketRhythmNight` have a live caller during the 365-day loop, or is rhythm state optional and off by default?

**Verdict: WORKS - live caller every Night in every session-backed run. Two persistence defects: a six-year invariant cap and an unread audit map.**

## What the docs promise

`lat.md/events-markets.md` §Market report rhythm: `advanceMarketRhythmNight` applies each due report once to the existing market prices; an `appliedReports` marker keyed by `id@yearIndex` makes each report pay at most once a year; `appendBoundedMarketNotices` keeps one notice per stable id under a 24-per-day cap.

## What the code and caller chain show

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 187) calls `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` inside its night-only branch (`if (clock.phase !== 'night') return state`, lines 138-142). The finance system is a canonical tick slot (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, after `markets`), so it runs on every night close of every run.
- `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`:
  - returns early without the seam (`state.extendedSystems?.marketRhythm === undefined`) or if no report is due;
  - filters `report.day === clock.day` and `!applied.includes(id@yearIndex)`;
  - multiplies both `pricesCents` and `basePricesCents` by `1 + bps/10_000` for each affected crop;
  - records a close (`recordMarketClose`) and appends the marker + `appliedReportBps`;
  - appends one stable notice per report (`NOTICE-MARKET-REPORT-<report>-<year>`).
- Ordering is correct: the evening close steps prices in the `markets` system (`src/farmbench/engine/market-system.ts#createMarketSystem`, `stepMarketPrices` only on phase `evening`), and the finance Night pass runs after it on the night tick, so the step is applied to the settled close, not overwritten by it.
- The seam is present in every session-backed run (stage 2), so the "optional and off by default" suspect is not true for agent runs; it remains true for raw `createRun` runs.
- Idempotency: replaying the same Night cannot double-apply (marker) or mint a suffixed notice (`appendBoundedMarketNotices` dedupes by id).
- `assertMarketRhythmState` (`src/farmbench/engine/state/invariants-extra.ts`, called from `src/farmbench/engine/state/invariants.ts` line 204) validates the marker list at every validated night close.

## What works

Live nightly caller, once-per-year marker, bounded/stable notices, invariant validation, and correct ordering relative to the evening close.

## What is broken or missing

- **F3 - the invariant cap of 24 breaks year 7+.** `assertMarketRhythmState` throws when `appliedReports.length > 24`. Four reports per year means the cap is reached after six years; in year 7 (index 6) the day-90 append makes 25 and the night-close invariant throws `TypeError: market report history exceeds its cap`. `farmbench run --years` accepts 1..100 (`lat.md/cli-and-operations.md`, `runRunCommand`), and sessions always enable rhythm, so a supported multi-year run crashes. The 365-day benchmark is unaffected.
- **F8 - `appliedReportBps` is write-only.** It is persisted (lines 249-252) but no tool or observation reads it (`marketRhythmStatus` returns only `appliedReports`), and the invariant does not bound it, so it grows four entries per year forever.
- **F9 - the Night pass overwrites the day's recorded close.** `recordMarketClose` (`src/farmbench/engine/markets.ts`) filters the same `yearIndex`/`day` and re-pushes, so the post-step price replaces the evening close already recorded by the market system for that day. `closeHistory` is the realized-close authority for forecast calibration (`src/farmbench/engine/marketing-plan.ts#realizedMarketPriceCents`), which therefore sees an announcement-adjusted close on report days.
- **F10 - the repricing decays.** The next evening's `stepMarketPrices` mean-reverts toward `profile.basePriceCents × seasonal factor` with `DAILY_MEAN_REVERSION = 0.12`, so 12% of the report step is erased per evening. The code comment at market-rhythm.ts lines 218-220 calls it "a persistent repricing"; it is persistent only in the sense that it is not discarded in one day.
- **F13 - a busy notice day can drop the report notice.** `appendBoundedMarketNotices` counts existing `NOTICE-MARKET-`/`PRICE-SPIKE`/`LIMIT` notices for the day against `MARKET_NOTICE_DAILY_LIMIT = 24`; the price step is applied and the marker written regardless, so the agent can lose the only explicit direction readout.

## How to fix

- Derive the cap from the horizon or prune markers older than the current year (keep a `reportsAppliedByYear` summary) (F3).
- Expose `appliedReportBps` through `marketRhythmStatus`/`calendar` and bound it in the invariant (F8).
- Record the rhythm close under a distinct key or skip `recordMarketClose` in the rhythm pass (F9).
- Either document the decay or keep a separate persistent level for report steps (F10).
- Reserve notice capacity for report notices or put the bps on the status readout (F13).

## Evidence

- `lat.md/events-markets.md` §Market report rhythm.
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 187).
- `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`, `#appendBoundedMarketNotices`, `#MARKET_NOTICE_DAILY_LIMIT`.
- `src/farmbench/engine/market-system.ts#createMarketSystem` (evening close).
- `src/farmbench/engine/state/invariants-extra.ts#assertMarketRhythmState`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- `src/farmbench/engine/markets.ts#recordMarketClose`, `#DAILY_MEAN_REVERSION`, `#stepMarketPrices`.

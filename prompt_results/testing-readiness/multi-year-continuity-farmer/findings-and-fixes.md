# Findings and fixes: multi-year continuity

Ranked by severity. All findings are `source-verified`; runtime behaviour was not
re-probed. Each fix names the file/symbol and a positive and a negative regression
scenario.

---

## MYF-01 (Medium) - Weather draws are not year-addressed, so every crop year replays year 0

- **File/symbol:** `src/farmbench/engine/weather.ts#dailyWeather` (`:374-463`),
  `#resolveWeatherForDay` (`:1988-2032`), `#climateRegimeForYear` (`:978-1032`).
- **Why:** every stochastic weather draw is `uniform(seed, 'weather', day, ...)`
  with `day` the day-of-year. `yearIndex` only selects the climate regime
  multiplier. In a 2-3 year run the base precipitation, temperature, wind,
  convective and storm-gust sequence is byte-identical each year, so a "multi-year"
  run has no interannual weather variability beyond the regime scaling. Insurance
  APH history, rotation decisions and drought/flood recurrence all read as
  artificially repeated. It is deterministic, so this is a realism defect, not a
  replay defect.
- **Exact fix:** add an explicit absolute-day coordinate to the daily generator,
  e.g. `dailyWeather(seed, dayOfYear, regime, yearIndex = 0)` and replace each
  `'weather', day,` phase with `'weather', absoluteRunDay(yearIndex, dayOfYear),`
  (import `absoluteRunDay` from `../core/calendar.ts`), then pass `input.yearIndex`
  from `resolveWeatherForDay`. Keep the `yearIndex = 0` default so year-0 bytes and
  every existing golden stay identical.
- **Regression (positive):** `weatherForRunDay({seed:'1', yearIndex:1, day:60})`
  differs from the year-0 day-60 record while both remain bit-identical on re-run.
- **Regression (negative):** year-0 weather hashes, `dailyWeather(seed, day)` and
  all committed reference-year values are unchanged.

## MYF-02 (Medium) - Time-weighted upkeep debt restarts at day 1 of each year

- **File/symbol:** `src/farmbench/engine/upkeep.ts#upkeepTimeWeightedDebtPoints`
  (`:361-376`), `#postUpkeepTimeWeightedAccrual` (`:388-446`),
  `#deferUpkeepItem` (`:155-161`), `UpkeepItem.deferredFromDay` (`:145`).
- **Why:** the age is `currentDay - item.deferredFromDay` using within-year days.
  An item deferred on year-0 day 350 ages to `max(0, 1 - 350) = 0` on year-1 day 1,
  so the incremental time-weighted accrual stops until the new year catches up.
  The base `applyUpkeepDeferredAccrual` keeps posting, so the missing amount is the
  time-weighted increment only. The doc claim "time-weighted by how long each item
  has been deferred" (`lat.md/machinery-labor.md:69`) is not true across years.
- **Exact fix:** persist `deferredFromYearIndex` on `UpkeepItem`, stamp it in
  `deferUpkeepItem(item, day, yearIndex = 0)`, and compute
  `absoluteRunDay(currentYearIndex, currentDay) - absoluteRunDay(item.deferredFromYearIndex ?? 0, fromDay)`
  inside `upkeepTimeWeightedDebtPoints`, adding a `currentYearIndex` parameter
  threaded from `postUpkeepTimeWeightedAccrual(state, clock)`.
- **Regression (positive):** an item deferred at year-0 day 350 has debt points
  `ceil((2)/7) * base` on year-1 day 2, not 0.
- **Regression (negative):** same-year deferral amounts and all year-0 ledger
  entries are byte-identical (default year index 0).

## MYF-03 (Low) - Unanchored work-order due dates are read as year 0 and re-anchored to the current year

- **File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay`
  (`:1571-1574`), `src/farmbench/engine/scheduler/index.ts:2306-2317`.
- **Why:** `absoluteDueDay` uses `order.dueYearIndex ?? 0`. The Night pass then
  stamps `dueYearIndex = completedClock.yearIndex` the first time the order is
  observed overdue, so an order that crosses the boundary while not yet observed
  overdue can have its deadline pushed forward a whole year. All current
  work-order producers either leave `dueDay` null or stamp `dueYearIndex`, so the
  path is latent (legacy/restored orders), not a live economic bug.
- **Exact fix:** stamp `dueYearIndex: clock.yearIndex` wherever `createWorkOrder`
  receives a `dueDay` (or derive it from `createdTick` through `clockAtTick` in
  `createWorkOrder`), and make the Night anchor run also for orders already past
  their within-year due day on the first Night after a rollover.
- **Regression (positive):** an order created in year 1 with `dueDay = 10` is
  overdue on year-1 day 11 and cancels after the cap.
- **Regression (negative):** a legacy order with no `dueYearIndex` restored from a
  year-0 save keeps its existing year-0 interpretation.

## MYF-04 (Low) - Paused and overdue cancel thresholds disagree at exactly 21 days, and the Night path bypasses the shared comparator

- **File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold`
  (`:105-107`), `#overdueCancelDue` (`:564-573`),
  `src/farmbench/engine/scheduler/index.ts:2284`.
- **Why:** paused orders cancel at `>= 21` days while overdue orders cancel at
  `> 21` (day 22), so `OVERDUE_AUTO_CANCEL_DAYS` does not mirror
  `AUTO_CANCEL_PAUSED_DAYS` as its comment (`carry-over.ts:109-114`) claims. The
  Night paused path also inlines `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS`
  instead of calling `isPastAutoCancelThreshold`, contradicting
  `lat.md/scheduler.md:71` ("the single comparator shared by the night
  stale-cancel path and `autoResumeDecision`"). Today the literal matches the
  helper, so behaviour is correct but the invariant is unenforced.
- **Exact fix:** call `isPastAutoCancelThreshold(pausedDays(...))` at
  `scheduler/index.ts:2284`; decide the overdue rule explicitly - either
  `>= OVERDUE_AUTO_CANCEL_DAYS` in `overdueCancelDue` or rename the doc/comment to
  "cancels after 21 full overdue days".
- **Regression (positive):** changing `AUTO_CANCEL_PAUSED_DAYS` changes both the
  Night cancel and `autoResumeDecision` together.
- **Regression (negative):** an order paused/overdue for 20 days is not cancelled.

## MYF-05 (Low) - `bearsWithinHorizon` counts a block that bears next year as within a one-year run

- **File/symbol:** `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`
  (`:1557-1559`), `#PERENNIAL_RUN_HORIZON_YEARS` (`:111`).
- **Why:** `yearsToBearing <= horizonYears` with horizon 1 is true when
  `yearsToBearing === 1`, but that harvest falls in year index 1, after a 365-day
  attempt ends. The flag is advisory (`get_perennial_status`, field status) but
  tells the agent a block can pay back inside the run when it cannot.
- **Exact fix:** use `yearsToBearing < horizonYears` (equivalently
  `nextHarvestYearIndex < state.clock.yearIndex + horizonYears`).
- **Regression (positive):** a 4-year apple block reports `bearsWithinHorizon:
  false`; a same-year strawberry reports true.
- **Regression (negative):** `nextHarvestYearIndex` and `yearsToBearing` values are
  unchanged.

## MYF-06 (Low) - Certification reachability gate assumes a single 365-day horizon

- **File/symbol:** `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`
  (`:186-192`).
- **Why:** `transition_years * 365 > 365 - clock.day` ignores `yearIndex` and any
  multi-year run horizon, so in year 2 of `--years 3` a 2-year transition is still
  refused unless the caller confirms. It also mis-reports when the enrollment day
  is early: `365 - clock.day` is the remainder of the current year, not the run.
- **Exact fix:** take a horizon end ordinal (default
  `absoluteRunDay(clock.yearIndex, 365)`) and test
  `absoluteRunDay(clock.yearIndex, clock.day) + transition_years * 365 > horizonEnd`;
  pass the real run horizon from the certification tool.
- **Regression (positive):** a 2-year transition is allowed (with confirmation) in
  a 3-year run on day 30.
- **Regression (negative):** a 3-year transition is still refused in a 1-year run.

## MYF-07 (Low) - Upkeep retention can silently drop deferred debt rows

- **File/symbol:** `src/farmbench/engine/upkeep.ts#recordChoreUpkeep`
  (`:208-211`), `#upkeepDebtByCategory` (`:306-321`).
- **Why:** `[...ledger.items, item].slice(-24)` evicts the oldest row regardless of
  status. Over a multi-year run a still-deferred item can be evicted, and its debt
  disappears from `upkeepDebtByCategory`/`assetDebtHaircutPct` without settlement.
- **Exact fix:** prune completed rows first, e.g. keep all `status !== 'done'`
  rows plus the newest done rows up to the 24-row bound; never evict a `deferred`
  row while it has unpaid `debtPoints`.
- **Regression (positive):** 30 done chores plus one deferred item retain the
  deferred item and its debt.
- **Regression (negative):** a ledger of 24 done rows is unchanged.

## MYF-08 (Low) - Upkeep due windows have no year, so they reopen annually

- **File/symbol:** `src/farmbench/engine/upkeep.ts#dueWindowOpen` (`:149-152`),
  `UpkeepItem.dueStartDay/dueEndDay` (`:142-143`).
- **Why:** the window is compared against day-of-year only. A deferred item whose
  window was days 100-140 in year 0 reopens in year 1 days 100-140, so "inside the
  due window" no longer means the same season and `deferralTradeoff` can be
  re-quoted for work already out of season.
- **Exact fix:** add `dueYearIndex` to `UpkeepItem` and compare absolute ordinals,
  or pass `(yearIndex, day)` and require both segments to match.
- **Regression (positive):** a year-0 window does not open in year 1.
- **Regression (negative):** same-year window checks are unchanged.

## MYF-09 (Info) - `weatherYearFor` addresses the regime's first year, not the current year

- **File/symbol:** `src/farmbench/engine/weather.ts#weatherYearFor`
  (`:1680-1699`).
- **Why:** it uses `climate.regime.startedYearIndex ?? 0` as `yearIndex`, so a regime
  spanning years 0-2 produces year-0 weather for all three calls. No live caller in
  `src/` today (helper/tests only).
- **Exact fix:** accept `yearIndex` as a parameter and pass it to
  `weatherForRunDay`; default to `startedYearIndex` only when omitted.
- **Regression (positive):** year 2 of a regime differs from year 0.
- **Regression (negative):** the default call keeps the current output.

## MYF-10 (Info) - Per-year accrual marker keys accumulate without pruning

- **File/symbol:** `src/farmbench/engine/finance-upkeep.ts#upkeepDeferredAccrualTickKey`
  (`:30-33`), `#upkeepDeferredAccrualTotalKey` (`:35-41`).
- **Why:** `programsState.funds` keeps one key per `(year, day, phase)` plus one per
  year forever. A multi-year run grows persisted state and the canonical hash input
  monotonically, even though only the current year's markers are ever read.
- **Exact fix:** at the first Night of a new year, drop `upkeep_accrual_tick:` keys
  whose year segment is older than `clock.yearIndex` (and optionally total keys
  older than one year), or store a single `{year, totalCents, lastTickKey}` record.
- **Regression (positive):** a 3-year run's `funds` key count stays bounded.
- **Regression (negative):** one-year accrual totals and postings are unchanged.

## MYF-11 (Low) - Scripted driver's per-year completion check can be satisfied by an older year's lot

- **File/symbol:** `src/farmbench/runner/scripted.ts` (`:353-359, 407-413, 929-958`).
- **Why:** `harvestedLotRecords` accumulates across years while
  `existingCropLotIds` only excludes lots still in inventory at year start. A
  prior-year lot that left inventory through spoilage/disposal (neither sold nor
  rejected) is still in `harvestedLotRecords`, so `yearCropLots.some(lot =>
  quantity > 0 && !sold && !rejected)` can be true for the wrong year and mask a
  failed current-year harvest. This weakens the driver's own regression value.
- **Exact fix:** capture `const yearLotStart = harvestedLotRecords.length` at the
  start of each year and filter `yearCropLots` from
  `harvestedLotRecords.slice(yearLotStart)`.
- **Regression (positive):** a deliberately broken year-2 harvest throws even when
  a year-1 lot was spoiled away.
- **Regression (negative):** a normal 2-year scripted run reports the same
  `harvestedCropLots`/`soldCropLots` counts.

---

## Summary

| ID | Severity | Area | Status |
| --- | --- | --- | --- |
| MYF-01 | Medium | Weather year addressing | Open |
| MYF-02 | Medium | Upkeep time-weighted year reset | Open |
| MYF-03 | Low | Due-date anchoring | Latent |
| MYF-04 | Low | Cancel comparator parity | Open |
| MYF-05 | Low | Perennial horizon flag | Open |
| MYF-06 | Low | Certification horizon gate | Open |
| MYF-07 | Low | Upkeep row retention | Open |
| MYF-08 | Low | Upkeep window year | Open |
| MYF-09 | Info | `weatherYearFor` helper | Open |
| MYF-10 | Info | Marker key growth | Open |
| MYF-11 | Low | Scripted year check | Open |

Counts: Medium 2, Low 7, Info 2, High 0. Runtime not re-probed.

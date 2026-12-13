# Stage: clock rollover and work-order carry-over

Docs: `lat.md/simulation.md` (Absolute day and horizons), `lat.md/scheduler.md`
(Carry-over and resume), `lat.md/weather.md` (Climate regimes), `lat.md/season-workflows.md`.

## What persists correctly

### One absolute-day authority
`absoluteRunDay(yearIndex, day)` at `src/farmbench/core/calendar.ts:94-102`
validates both inputs and returns `yearIndex * 365 + day - 1`. It is zero-based and
monotonic, so a comparison across the year boundary is a plain integer compare.

### Clock rolls exactly once per year
`advancePhase` at `src/farmbench/engine/clock.ts:100-131` only increments
`yearIndex` when `day === 365` and the phase is `night`; `clockAtTick`
(`clock.ts:82-97`) is its inverse by division/modulo on `DAYS_PER_CROP_YEAR`. A
day-365 off-by-one would show as a duplicate or skipped day, and the arithmetic
does not produce one. The scripted multi-year driver asserts the morning boundary
each day (`src/farmbench/runner/scripted.ts:422-428`), so a double roll would throw
rather than silently skip a year.

### Carry-over ages in absolute days
`pausedDays` (`src/farmbench/engine/scheduler/carry-over.ts:376-395`) subtracts
`absoluteRunDay` values when `currentYearIndex` is supplied, and the Night path
supplies it (`src/farmbench/engine/scheduler/index.ts:2284, 2398`). The same is
true of `overdueDays` (`carry-over.ts:543-558`) and `resumeWindowOpen`
(`carry-over.ts:579-589`). Caps are `MACHINE_HOLD_DAYS = 5`
(`carry-over.ts:93`), `AUTO_CANCEL_PAUSED_DAYS = 21` (`:96`),
`OVERDUE_AUTO_CANCEL_DAYS = 21` (`:114`) and `OVERDUE_BUMP_CAP = 7` (`:123`).
`autoResumeDecision` (`:665-774`) re-validates window, plow obligation, operator
pause, resume gates, work window and operator availability in that documented
order, and `applyResumeCancel` (`:784-830`) books the sunk cost only when it is
positive, keeping no-op runs byte-identical.

## What does not carry a year

### Weather repeats every crop year
`dailyWeather(seed, day, regime)` at `src/farmbench/engine/weather.ts:374-463` is
addressed only by `(seed, day)`; temperature, precipitation, humidity, wind,
convective cell and storm gust draws never see `yearIndex`.
`resolveWeatherForDay` (`weather.ts:1988-2032`) passes the clock's day of year,
not an absolute day. The climate regime (`climateRegimeForYear`, `:978-1032`)
is drawn per year and applies multipliers, so year 2 differs from year 1 only by
the regime multiplier and wet/dry label - the base 365-day sequence is a replay.
Determinism is preserved; interannual variability is not. See finding MYF-01.

### Overdue anchor can move a due date into the next year
`absoluteDueDay` (`src/farmbench/engine/scheduler/work-orders.ts:1571-1574`)
treats an unanchored `dueDay` as crop year 0. The Night pass then anchors
`dueYearIndex` to the current year the first time it observes the order overdue
(`scheduler/index.ts:2306-2317`). A legacy order that crosses the boundary while
not yet observed overdue can therefore have its deadline pushed a full year out.
Every current work-order producer either leaves `dueDay` null or stamps
`dueYearIndex`, so this is a latent path, not a live economic bug. See MYF-03.

### Two cancel comparators differ at exactly 21 days
The paused-order TTL cancels at `>= 21` days (`isPastAutoCancelThreshold`,
`carry-over.ts:105-107`) but the overdue TTL cancels at `> 21` days
(`overdueCancelDue`, `carry-over.ts:564-573`), i.e. on day 22. The Night paused
path also inlines `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS`
(`scheduler/index.ts:2284`) instead of calling the helper the docs call the
single comparator. Behaviour agrees today by coincidence of the literal. See
MYF-04.

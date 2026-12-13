# Stage: certifications, leases, upkeep debt, stewardship

Docs: `lat.md/compliance-trade.md` (Certifications), `lat.md/land-water.md`
(Leases), `lat.md/machinery-labor.md` (Inputs and upkeep), `lat.md/runner-scripts.md`
(Difficulty, conduct, and stewardship), `lat.md/finance.md` via
`lat.md/enterprise-economics.md` (Upkeep, insurance, and lending).

## What persists correctly

### Certification ordinals span years
`certificationOrdinal(clock) = yearIndex * 365 + day`
(`src/farmbench/engine/certifications.ts:63-65`), and its inverse
`clockFromCertificationOrdinal` (`:67-75`) round-trips. `certificationStatus`
(`:80-106`) compares transition end (`:100-105`), suspension until
(`:85-93`) and expiry (`:94-99`) on that ordinal, so a multi-year suspension or
transition is not truncated at day 365. `certificationDaysRemaining`
(`:144-156`) uses the same subtraction.

### Lease notice recurrence handles multi-year terms
`missedNoticeRecurrenceDay(termEndDay)` (`src/farmbench/engine/lease-shared.ts:25-30`)
returns day 185 for a term ending inside the first year, otherwise
`termEndDay + 185`. The day-185 renewal (`renewLeasesOnNoticeDay`,
`src/farmbench/engine/lease-engine.ts:1583-1690`) consumes the notice it acted on
and stamps `noticeYearIndex`/`renewalYearIndex = clock.yearIndex + 1`, so a stale
notice cannot end a later term.

### Base upkeep accrual is year-keyed and re-capped
`applyUpkeepDeferredAccrual` (`src/farmbench/engine/finance-upkeep.ts:62-140`)
marks each `(year, day, phase)` once (`:30-33`) and tracks a per-year cumulative
total (`:35-41`) capped at 53 weekly accruals (`:43-59`). A new year gets a fresh
cap and continues accruing.

### Stewardship is a pure opening/terminal read
`buildStewardshipReport` (`src/farmbench/runner/stewardship.ts:44-77`) compares
opening and terminal soil organic matter, compaction, erosion, welfare,
reputation and NAV. It carries `horizonDays` from the caller and does no year
arithmetic, so it cannot reset anything; its accuracy depends on the terminal
state being complete.

## What is off

### The time-weighted upkeep clock resets at day 1
`upkeepTimeWeightedDebtPoints(items, currentDay)`
(`src/farmbench/engine/upkeep.ts:361-376`) computes
`currentDay - item.deferredFromDay` from within-year days only. An item deferred on
day 350 of year 0 reads `1 - 350 -> max(0, ...) = 0` on day 1 of year 1, so the
incremental top-up posted by `postUpkeepTimeWeightedAccrual` (`:388-446`) stops
until the new year's day passes the old deferral day. The base accrual above keeps
running, so the loss is the time-weighted increment, not the whole debt. See
MYF-02.

### Single-year horizon in the certification gate
`certificationUnreachableThisRun` (`certifications.ts:186-192`) tests
`transition_years * 365 > 365 - clock.day`, which ignores `yearIndex` and any
multi-year `--years` horizon. In year 2 of a multi-year run it still assumes only
the remainder of the current year is available. See MYF-06.

### Upkeep row retention can drop deferred debt
`recordChoreUpkeep` (`upkeep.ts:186-213`) keeps `[...ledger.items, item].slice(-24)`.
Once 24 rows exist, a deferred row can be dropped and its debt silently leaves
`upkeepDebtByCategory` (`:306-321`). See MYF-07.

### Due windows have no year
`dueWindowOpen(item, day)` (`upkeep.ts:149-152`) compares day-of-year only, so a
deferred item's window reopens in every later year. See MYF-08.

# Stage 6 — Cross-week booking

Is each week's pool tracked independently, with no stale availability freeing committed days?

## Intent (docs)

`lat.md/machinery-labor.md#...`: seeded weekly pool varies by week and year.

## Source-verified

- `contractorWeekQuote(seed, service, weekIndex, yearIndex)` and `contractorPoolCrewDays` are keyed by `yearIndex*365 + weekIndex*7`, so different weeks draw independent pools. **[source-verified]**
- `bookedCrewDaysForWeek:495-510` filters scheduled rows with `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (`:505-506`) before bucketing by week. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

Week-5 combine_harvest pool is 23 in both year 0 and year 1 (the seeded draw uses the day coordinate); the *drawdown* filter is still current-year-only. **[source-verified]**

## Verdict

**Partial.** Weeks are independent, but a booking made now for week 5 of a later year is excluded from that year's quote because `contractorContext` always passes the current year — the same crew-days can be sold twice across years (F1).

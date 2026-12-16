# Stage 3 - Context feed

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/tools/registry/machinery/hire-contractor.ts#contractorContext`
  (hire-contractor.ts:137-146) returns
  `{ bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex),
  contractorScore }`.
- `bookedCrewDaysForWeek` (hire-contractor.ts:106-133) sums every scheduled
  `contractor_booking` for that service and year, splitting each item's
  `quantity` across its start..end weeks with largest-remainder distribution, so
  a multi-week booking draws the right amount from each week.
- That context is threaded into `bookContractor`
  (`bookContractor({..., ...contractorContext(state, service, weekIndex)})`,
  hire-contractor.ts:709-717) and into every quote path
  (hire-contractor.ts:159, 183, 511, 549, 699).

## What is broken or missing

- `bookedCrewDaysForWeek` filters on `(item.dueYearIndex ?? clock.yearIndex) ===
  clock.yearIndex` (hire-contractor.ts:116). A booking whose start day is
  before the current day is stamped for the next year (hire-contractor.ts:490-493),
  so its crew days are invisible to the pool check this year - correct for the
  current year's pool, but the *quote* for that future week is still computed
  with `contractorWeekQuote(..., state.clock.yearIndex)` in
  `contractorContext` (no year parameter), i.e. against this year's seeded
  pool and NPC share.
- The context has no per-enterprise identity, so all enterprises booking the
  same service share the drawdown (good) but the agent cannot see which booking
  consumed it.

## Fix

- Pass the booking year through `contractorContext` to `contractorWeekQuote`
  (and to `bookedCrewDaysForWeek`), so a future-week quote uses that week's
  pool. Return the contributing booking ids in the context for disclosure.

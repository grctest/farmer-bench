# Stage 6 - Cross-week booking

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Each week has its own pool and NPC share: `contractorPoolCrewDays` and
  `contractorBookedShare` are keyed by `weekIndex` (contractor-capacity.ts:142-196),
  so a booking in week 20 does not free or consume week 21.
- `bookedCrewDaysForWeek` attributes a multi-week booking to each covered week
  proportionally (hire-contractor.ts:124-131), so a later week is not falsely
  empty.
- `nextWeekWithCapacityFor` scans quotes with per-week context and checks the
  physical free days for the requested crew size (contractor-capacity.ts:254-280).

## What is broken or missing

- Year mismatch: when `startDay < state.clock.day`, the booking is for the next
  year (hire-contractor.ts:490-493), but `contractorContext` always quotes
  `state.clock.yearIndex` (hire-contractor.ts:137-146) - the pool and NPC share
  used to validate the booking belong to the wrong year. Because the pool draw
  is a function of `yearIndex`, the bound checked is not the bound consumed.
- `bookedCrewDaysForWeek` also ignores bookings stamped for another year
  (hire-contractor.ts:116), so a next-year booking neither draws this year's
  pool (correct) nor is counted against next year's (because the check never
  looks at next year).

## Fix

- Thread the resolved `bookingYearIndex` through the quote/context calls so
  capacity and drawdown use the same year as the persisted booking, and extend
  the year filter in `bookedCrewDaysForWeek` to accept that year.

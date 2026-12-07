# Stage 6 — Cross-week booking

Book a later week; confirm each week's pool is tracked independently with no stale availability freeing committed days.

## Verdict: Partial

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `hire_contractor` for another week/year |
| Registration/availability | as stage 4 |
| Handler | `bookContractor` with `yearIndex: bookingYearIndex` (`hire-contractor.ts:536-547`) |
| Engine mutation | new scheduled item with `dueYearIndex` |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.scheduled` keyed by week and due year |
| Observation/alert | `weekIndex` in result |
| Ledger/NAV | locked cost |
| Source symbol | `src/farmbench/tools/registry/machinery/hire-contractor.ts:115`, `487-490` |
| Evidence class | source-verified |

## Trace

Within one calendar year, each week is independent: `contractorPoolCrewDays` keys the seeded draw on `weekIndex * 7` (`contractor-capacity.ts:136`), and `bookedCrewDaysForWeek` returns only bookings overlapping that week (`hire-contractor.ts:121-130`). No stale availability frees committed days.

Across a year boundary it breaks: a booking made when `startDay < clock.day` is stored with `dueYearIndex = clock.yearIndex + 1` (`hire-contractor.ts:487-490`) and priced against the **next** year's pool (`:543`), but `bookedCrewDaysForWeek` filters on `state.clock.yearIndex` (`:115`). So (a) prior next-year bookings in that week are invisible and can be oversubscribed, and (b) current-year bookings in the same week are wrongly counted against the next-year pool. See finding SRC-M1.

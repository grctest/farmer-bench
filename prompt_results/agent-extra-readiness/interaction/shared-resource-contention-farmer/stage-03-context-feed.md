# Stage 3 — Context feed

Trace `contractorContext`; does it accumulate prior bookings' drawdown and hand it to `bookContractor`?

## Verdict: Functional (with a cross-year caveat)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal helper + tool path |
| Registration/availability | `hire-contractor.ts:135` |
| Handler | `contractorContext` → `bookContractor` (`hire-contractor.ts:536-547`, `701-710`) |
| Engine mutation | none (read) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.scheduled` contractor bookings |
| Observation/alert | via market view |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/machinery/hire-contractor.ts:105-144` |
| Evidence class | source-verified |

## Trace

`contractorContext(state, service, weekIndex)` returns `{ bookedCrewDays: bookedCrewDaysForWeek(...), contractorScore }` (`hire-contractor.ts:135-144`). `bookedCrewDaysForWeek` sums `quantity` over every `contractor_booking` scheduled item for the same service, distributing a multi-week booking's crew-days across its weeks (`hire-contractor.ts:105-132`). That drawdown is spread into `bookContractor` both as named options and into the week context (`hire-contractor.ts:536-547`).

The caveat: `bookedCrewDaysForWeek` filters `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex` (`hire-contractor.ts:115`). When `hire_contractor` books a **future year** window (`bookingYearIndex = yearIndex + 1` when `startDay < clock.day`, `hire-contractor.ts:487-490`), the new booking's year does not match the clock year, so it is excluded from its own pool drawdown. See stage 6 and finding SRC-M1.

# Stage 5 — Repeated bookings

Book the same week again; are additional bookings bounded by the remaining pool rather than oversubscribing it?

## Verdict: Functional (same year)

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `hire_contractor` repeated |
| Registration/availability | as stage 4 |
| Handler | `bookContractor` with `bookedCrewDaysForWeek` |
| Engine mutation | another `contractor_booking` item |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | cumulative `state.scheduled` |
| Observation/alert | `remainingCapacityPct` in result (`hire-contractor.ts:689-692`) |
| Ledger/NAV | locked cost per booking |
| Source symbol | `src/farmbench/engine/contractor-capacity.ts:388-396` |
| Evidence class | source-verified |

## Trace

On each repeat, `bookedCrewDaysForWeek` includes all prior bookings for the service/week (`hire-contractor.ts:105-132`), and `bookContractor` recomputes `physicalFreePct` as `pool - (NPC booked + agent booked)` (`contractor-capacity.ts:388-391`). `availableCrewDays` is the minimum of the reputation-adjusted and physical figures (`:392-395`), so a high reputation cannot exceed the physical pool (the comment at `:385-387` states this explicitly). A request exceeding the remainder returns `CONTRACTOR_UNAVAILABLE` with a `nextAvailableWeek` verified by `nextWeekWithCapacityFor` (`:413-430`). Same-year repeated bookings are therefore bounded. (The cross-year case is stage 6.)

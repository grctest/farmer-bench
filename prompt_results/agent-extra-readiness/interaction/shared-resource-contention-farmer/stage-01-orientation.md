# Stage 1 — Orientation

Do observation tools surface the shared crew-day pool, booked share, weekly quote and enabling booking tools before the agent reserves capacity?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_contractor_market`, `get_machinery_status` |
| Registration/availability | machinery domain, read-only |
| Handler | `contractorMarketView` (`src/farmbench/tools/registry/machinery.ts:455-505`) |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | reads `state.scheduled`, reputation |
| Observation/alert | per service/week: `poolCrewDays`, `seededBookedCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`, `index`, `nextAvailableWeek` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/tools/registry/machinery.ts:455` |
| Evidence class | source-verified |

## Trace

`contractorMarketView` builds one view shared by both read tools (`machinery.ts:448-455`). For each service and each of `weekCount` weeks it quotes `contractorWeekQuote`, adjusts by `contractorContext(state, service, weekIndex)` (all prior bookings for that service/week plus reputation) and publishes available crew-days, rate and index (`machinery.ts:461-496`). `nextAvailableWeek` is the first week with at least one available crew-day (`machinery.ts:497-501`). The booking tool `hire_contractor` is the named enabling action in its description. Orientation is complete.

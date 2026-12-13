# Stage 11 - Observation and next enabling tool

**Claim under test:** the observation discloses eight-week quotes, booked share, remaining crew-days, booked week and field, locked cost, stand maturity and external-labour policy; alerts name the exact closed gate; and the agent can see the next action.

## Verdict: Partially functional (Low `CH-12`)

The combine slice is the most complete contractor slice, but the booking-list capacity uses a year-0 quote and the forfeiture alert names the wrong tool.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Eight-week harvest quotes | `src/farmbench/engine/observe-views.ts:4847-4879` | source-verified | Pass - pool, booked, remaining, rate, index per week |
| Next week with capacity | `src/farmbench/engine/observe-views.ts:4876-4879,4986-4988` | source-verified | Pass with `CH-04` caveat (no crew-day check) |
| Booked share / remaining crew-days | `src/farmbench/engine/observe-views.ts:4847-4875` | source-verified | Pass |
| Booking rows: week, field, locked cost | `src/farmbench/engine/observe-views.ts:4747-4821` | source-verified | Pass |
| Booking remaining capacity year | `src/farmbench/engine/observe-views.ts:4771-4782` (`contractorWeekQuote` without `yearIndex`) | source-verified | Fail - year 0 quote in later years (`CH-12`) |
| Stand maturity | `src/farmbench/engine/observe-views.ts:4755-4763` (`standStage`) | source-verified | Pass |
| Enabling tool for immature stand | `src/farmbench/engine/observe-views.ts:4758-4760`; `src/farmbench/engine/observe-alerts.ts:3813` | source-verified | Pass |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` (`allowExternalLabor`) | source-verified | Pass |
| Unavailable alert | `src/farmbench/engine/observe-alerts.ts:3802` -> `get_contractor_market` | source-verified | Pass |
| Forfeiture alert | `src/farmbench/engine/observe-alerts.ts:3803` -> `spray_field` | source-verified | Fail (`CH-11`) |
| Maturity notice in booking row | `src/farmbench/engine/observe-views.ts:4758-4760` | source-verified | Pass |
| Locked cost visible | `src/farmbench/engine/observe-views.ts:4804-4806` | source-verified | Pass |

## Trace

- **Public tool/action.** `buildObservation` contractor slice; `get_contractor_market`; `get_machinery_status`.
- **Registration and availability.** Observation is a reporting pass, always present.
- **Handler.** `v6ObservationViews(state, seed)`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Not applicable.
- **Persisted state and invariants.** Reads scheduled bookings and reputation.
- **Observation and alerts.** As the matrix.
- **Ledger/NAV.** Not applicable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-12` (Low): pass `yearIndex` (and the same capacity context) to the quote used for a booking row; see [findings-and-fixes.md](findings-and-fixes.md).

# Stage 11 - Observation and next enabling tool

**Claim under test:** observation discloses 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, seed availability, soil temperature and external-labour policy; the enabling rejection names `plant_field`; alerts point to the next action.

## Verdict: Partially functional (`PL-06`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Plant 8-week quotes | `src/farmbench/engine/observe-views.ts:4911-4941` | source-verified | Pass |
| Booked share / remaining | `observe-views.ts:4911-4941` | source-verified | Pass |
| Booking rows | `observe-views.ts:4747-4821` | source-verified | Pass |
| Booking capacity year | `observe-views.ts:4771-4782` | source-verified | Fail (`PL-06`) |
| Locked cost | `observe-views.ts:4804-4806` | source-verified | Pass |
| Seed availability | inventory view in observation | source-verified | Pass |
| Soil temperature | field soil view in observation | source-verified | Pass |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| Enabling rejection names `plant_field` | `hire-contractor.ts:254-276`; `observe-views.ts:4761-4763` | source-verified | Pass |
| Alert for unavailable | `src/farmbench/engine/observe-alerts.ts:3802` -> `get_contractor_market` | source-verified | Pass |
| Alert for awaiting enablement | `observe-alerts.ts:3804` -> `plant_field` | source-verified | Pass |

## Trace

- **Public tool/action.** `buildObservation`; `get_contractor_market`; `get_machinery_status`.
- **Registration and availability.** Reporting pass.
- **Handler.** `v6ObservationViews`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Not applicable.
- **Persisted state and invariants.** Reads bookings/reputation/fields.
- **Observation and alerts.** As matrix.
- **Ledger/NAV.** Not applicable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `PL-06` (Low).

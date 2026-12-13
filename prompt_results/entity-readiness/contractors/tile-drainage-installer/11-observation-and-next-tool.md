# Stage 11 - Observation and next enabling tool

**Claim under test:** observation discloses eight-week quotes, booked share, remaining crew-days, booked week and field, locked cost, the field's drainage/trafficability state, blowout/outlet status and external-labour policy; alerts name the next action.

## Verdict: Partially functional (`TD-12`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Booking rows | `src/farmbench/engine/observe-views.ts:4747-4821` | source-verified | Pass |
| Locked cost | `observe-views.ts:4804-4806` | source-verified | Pass |
| Field tile state | `observe-views.ts:3009` | source-verified | Pass |
| Blowout/outlet status | `src/farmbench/tools/registry/observability.ts:2472` (probability published by a tool, not the compact slice) | source-verified | Partial |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| Tiling 8-week quotes in compact slice | `observe-views.ts:4823-5010` covers spraying, combine, drill, plant and till only | source-verified | Fail (`TD-12`) |
| Booking capacity year | `observe-views.ts:4771-4782` | source-verified | Fail (same root as `TD-12`) |
| Alert for unavailable | `src/farmbench/engine/observe-alerts.ts:3802` -> `get_contractor_market` | source-verified | Pass |
| Alert for forfeiture | `observe-alerts.ts:3803` -> `spray_field` | source-verified | Drift for tiling |

## Trace

- **Public tool/action.** `buildObservation`; `get_contractor_market`; `get_machinery_status`.
- **Registration and availability.** Reporting pass.
- **Handler.** `v6ObservationViews`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Not applicable.
- **Persisted state and invariants.** Reads bookings/reputation/field drainage.
- **Observation and alerts.** As matrix.
- **Ledger/NAV.** Not applicable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-12` (Low): no tiling quote in the compact slice and year-0 capacity in booking rows.

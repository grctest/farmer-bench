# Stage 11 - Observation and next enabling tool

**Claim under test:** observation discloses 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, no-till/trafficability state, residue and external-labour policy; alerts name the next action.

## Verdict: Partially functional (`TL-07`, `TL-09`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Till 8-week quotes | `src/farmbench/engine/observe-views.ts:4942-4974` | source-verified | Pass |
| Booked share / remaining | `observe-views.ts:4942-4974` | source-verified | Pass |
| Booking rows | `observe-views.ts:4747-4821` | source-verified | Pass |
| Booking capacity year | `observe-views.ts:4771-4782` | source-verified | Fail (`TL-07`) |
| Locked cost | `observe-views.ts:4804-4806` | source-verified | Pass |
| Field residue/soil | field views in `observe-views.ts` (field state projection) | source-verified | Pass |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| No-till / trafficability state | field tillage system and soil are published; the hire refusal data names `set_tillage_system` (`hire-contractor.ts:298-309`) | source-verified | Pass |
| Alert for unavailable | `src/farmbench/engine/observe-alerts.ts:3802` -> `get_contractor_market` | source-verified | Pass |
| Alert for forfeiture | `observe-alerts.ts:3803` -> `spray_field` | source-verified | Drift (`TL-10` adjacent) |
| Peak-week documentation | `lat.md/machinery-labor.md:85` says 6 for till | committed-artifact | `TL-09` |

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

- `TL-07` (Low), `TL-09` (Low).

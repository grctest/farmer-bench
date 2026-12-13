# Stage 11 - Observation and next enabling tool

**Claim under test:** observation discloses 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, recorded-only nature and external-labour policy; alerts name the next action (wait for grain in store, rebook, meet the quote, run the real delivery under driver rules, or cancel).

## Verdict: Partially functional (`TR-07`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Booking rows | `src/farmbench/engine/observe-views.ts:4747-4821` | source-verified | Pass |
| Locked cost / penalty | `observe-views.ts:4804-4817` | source-verified | Pass |
| Recorded-only flag | `observe-views.ts:4764-4770` | source-verified | Pass |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| Truck quote in compact slice | `observe-views.ts:4823-5010` (five services only) | source-verified | Gap (`TR-07`) |
| Booking capacity year | `observe-views.ts:4771-4782` | source-verified | Fail (`TR-07`) |
| Alert for unavailable | `src/farmbench/engine/observe-alerts.ts:3802` -> `get_contractor_market` | source-verified | Pass |
| Alert for forfeiture | `observe-alerts.ts:3803` -> `spray_field` | source-verified | Drift (folded into `TR-07`) |

## Trace

- **Public tool/action.** `buildObservation`; `get_contractor_market`.
- **Registration and availability.** Reporting pass.
- **Handler.** `v6ObservationViews`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Not applicable.
- **Persisted state and invariants.** Reads bookings/reputation.
- **Observation and alerts.** As matrix.
- **Ledger/NAV.** Not applicable.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TR-07` (Low).

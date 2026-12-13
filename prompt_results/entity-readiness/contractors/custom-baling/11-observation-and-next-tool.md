# Stage 11 - Observation and next enabling tool

**Claim under test:** observation discloses eight-week quotes, booked share, remaining crew-days, booked week and field, locked cost, swath/curing and moisture conditions, recorded-only nature and external-labour policy; alerts name the next action.

## Verdict: Partially functional (`BA-06`, `BA-08`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Booking rows | `src/farmbench/engine/observe-views.ts:4747-4821` | source-verified | Pass |
| Locked cost / penalty | `observe-views.ts:4804-4817` | source-verified | Pass |
| Recorded-only flag | `observe-views.ts:4764-4770` | source-verified | Pass |
| Curing/moisture alert | `src/farmbench/engine/observe-alerts.ts:2711-2725` | source-verified | Pass |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| Baling quote in compact slice | `observe-views.ts:4823-5010` (five services only) | source-verified | Fail (`BA-08`) |
| Booking capacity year | `observe-views.ts:4771-4782` | source-verified | Fail (`BA-08`) |
| Next enabling tool in hire data | `hire-contractor.ts:686,1166-1168` -> `haul_load` | source-verified | Fail (`BA-06`) |
| Forfeiture alert tool | `observe-alerts.ts:3803` -> `spray_field` | source-verified | Drift (recorded under `BA-08`) |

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

- `BA-06` (Low), `BA-08` (Low).

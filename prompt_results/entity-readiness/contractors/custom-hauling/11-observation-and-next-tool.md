# Stage 11 - Observation and next enabling tool

**Claim under test:** observation discloses 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, recorded-only nature and external-labour policy; alerts name the next action (wait for grain in store, rebook, meet the quote, run the real delivery path, or cancel).

## Verdict: Partially functional (Low `HU-07`, `HU-09`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Booking rows | `src/farmbench/engine/observe-views.ts:4747-4821` | source-verified | Pass |
| Locked cost | `observe-views.ts:4804-4806` | source-verified | Pass |
| Recorded-only flag | `observe-views.ts:4764-4770` | source-verified | Pass |
| Next enabling tool | `observe-views.ts:4770`; `hire-contractor.ts:686,1166-1168` | source-verified | Pass |
| External labour allowed | `src/farmbench/engine/observe.ts:3677` | source-verified | Pass |
| Booking capacity year | `observe-views.ts:4771-4782` (quote without `yearIndex`) | source-verified | Fail (`HU-07`) |
| Hauling 8-week quotes in compact slice | `observe-views.ts:4823-5010` covers spraying, combine, drill, plant and till only | source-verified | Gap (`HU-09`) - `get_contractor_market` publishes all nine (`machinery.ts:459-509`) |
| Alert for unavailable | `src/farmbench/engine/observe-alerts.ts:3802` -> `get_contractor_market` | source-verified | Pass |
| Alert for forfeiture | `observe-alerts.ts:3803` -> `spray_field` | source-verified | Drift, but for hauling the useful tool is the delivery path; record as part of `HU-09` |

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

- `HU-07` (Low), `HU-09` (Low).

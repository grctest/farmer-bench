# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E but changes no crop/soil state; hired crew-days substitute for an owned truck/operator without double-counting; livestock feed deliveries, bin drawdown and elevator receiving are touched only by the true delivery path; and the service stays distinct from trucking, combine, tiling and baling.

## Verdict: Fully Functional (Low `HU-08`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665`; `hire-contractor.ts:196` | source-verified | Pass |
| No field state change | `hire-contractor.ts:849-1087` (no haul branch); `coop-system.ts:824-830` | source-verified | Pass |
| No machine wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No worker/fatigue write | none in the handler | source-verified | Pass |
| Bin/livestock/elevator untouched | no inventory, herd or market write on the recorded path | source-verified | Pass |
| Distinct services | `opMap` `hire-contractor.ts:776-787`; recorded-only set `:60-64` | source-verified | Pass - trucking shares the haul branch but is a distinct service id/rate |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `HU-08` |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Booked/immediate branches.
- **Engine mutation.** Ledger only for the recorded service.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Scheduled item removed at settlement.
- **Observation and alerts.** Booking row.
- **Ledger/NAV.** Expense.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `HU-08` (Low).

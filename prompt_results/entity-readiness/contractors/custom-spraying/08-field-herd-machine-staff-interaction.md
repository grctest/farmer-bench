# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E; the later application changes only that field's crop/pest state; hired crew-days substitute for an owned sprayer/operator without double-counting; a downwind apiary or sensitive neighbour gates the real application; and the service stays distinct from plant/till/combine.

## Verdict: Fully functional (Low `SP-10`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665`; `hire-contractor.ts:196` | source-verified | Pass |
| Application writes only that field | `src/farmbench/engine/crop-operations.ts:852-1330` (field index map) | source-verified | Pass |
| No owned sprayer wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No operator double count | no worker/fatigue/owner-hour write | source-verified | Pass |
| Neighbour/apiary gate on the real application | `src/farmbench/tools/registry/field-work.ts:390-415`; `src/farmbench/engine/crop-operations.ts:1060-1072` | source-verified | Pass on `spray_field` |
| Same gate on immediate contractor spray | `hire-contractor.ts:984-1046` | source-verified | Fail (`SP-01`) |
| Distinct from other services | `opMap` `hire-contractor.ts:776-787`; recorded-only set `:60-64` | source-verified | Pass |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `SP-10` |

## Trace

- **Public tool/action.** `hire_contractor`, `spray_field`.
- **Registration and availability.** M/A/E.
- **Handler.** Immediate branch / `createSprayWorkOrder`.
- **Engine mutation.** `applySprayWorkOrder`.
- **Scheduler/Night caller.** Booked settlement.
- **Persisted state and invariants.** Field spray state, inventory, booking.
- **Observation and alerts.** Booking row carries field and stand stage.
- **Ledger/NAV.** Separate.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-10` (Low).

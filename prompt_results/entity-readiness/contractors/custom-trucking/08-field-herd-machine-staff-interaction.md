# Stage 8 - Interaction with fields, herds, machines and staff

**Claim under test:** the booking consumes a real `fieldId` in M/A/E but changes no crop, soil or bin state; hired crew-days substitute for an unavailable owned truck/operator without double-counting; CDL/farm-exemption and axle rules bind the driver on the real delivery; and the service is distinct from hauling, combine, till and plant.

## Verdict: Fully Functional (Low `TR-08`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field and phase | `hire-contractor.ts:277-324,633-665,196` | source-verified | Pass |
| No field crop/soil/bin change | `hire-contractor.ts:849-1087` (no haul branch); `coop-system.ts:824-830` | source-verified | Pass |
| No machine wear/fuel | `hire-contractor.ts:1101-1103,1182-1184` | source-verified | Pass |
| No worker/fatigue write | none in handler | source-verified | Pass |
| CDL/axle on real delivery | `src/farmbench/engine/scheduler/index.ts:295-490` | source-verified | Pass |
| Distinct services | `opMap` `hire-contractor.ts:776-787`; ids at `contractor-capacity.ts:32-42` | source-verified | Pass - trucking and hauling share `haul` operation but not id or pool |
| Spec start day declared | `src/farmbench/engine/state/record-state.ts:97-114` | source-verified | `TR-08` |

## Trace

- **Public tool/action.** `hire_contractor`.
- **Registration and availability.** M/A/E.
- **Handler.** Booked/immediate.
- **Engine mutation.** Ledger only.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Booking lifecycle.
- **Observation and alerts.** Booking row.
- **Ledger/NAV.** Expense.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TR-08` (Low).

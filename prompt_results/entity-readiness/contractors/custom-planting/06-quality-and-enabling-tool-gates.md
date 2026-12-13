# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** the rejection points to `plant_field`; seed availability and the soil-temperature gate stay live in the enabling action; population/stand quality is persisted; a blocked planting leaves the booking recoverable; and no caller stand or seed label bypasses the gate.

## Verdict: Fully Functional (Low `PL-08`, `PL-10`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Rejection names `plant_field` | `hire-contractor.ts:254-276` | source-verified | Pass |
| Seed availability enforced | `src/farmbench/tools/registry-work-order-planting.ts` seed drawdown / inventory checks | source-verified | Pass |
| Soil temperature/frost gate | `src/farmbench/tools/registry-work-order-planting.ts` frost/soil checks | source-verified | Pass |
| Stand population/depth/downforce persisted | `src/farmbench/engine/crop-completion.ts:1118-1121`; stand fields written by `applyPlantCompletion` | source-verified | Pass |
| Zone stand parity helper wired | `src/farmbench/engine/crop-zones.ts:594-616` | source-verified | Fail - no caller (`PL-08`) |
| Blocked planting leaves booking recoverable | `src/farmbench/engine/coop-system.ts:924-964` defers up to three times | source-verified | Pass, with a three-day cap (`PL-09`) |
| Caller stand label cannot bypass | booking gate compares persisted spec terms (`registry-work-order-planting.ts:225-283`) | source-verified | Pass |
| `bookingId` validated before order creation | `registry-work-order-planting.ts:191-283` | source-verified | Pass for plant; `spray_field` differs (`PL-10` is about spray, noted for contrast) |
| Contract photo/soil gate authority | `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | source-verified | Pass - plant-back gate exists |

## Trace

- **Public tool/action.** `plant_field`.
- **Registration and availability.** M/A/E.
- **Handler.** `createPlantWorkOrder` in `src/farmbench/tools/registry-work-order-planting.ts`.
- **Engine mutation.** Seed drawdown, stand creation.
- **Scheduler/Night caller.** Night settlement reads the completed order.
- **Persisted state and invariants.** Stand fields and inventory.
- **Observation and alerts.** Enabling tool and stand views.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `PL-08` (Low): exported parity authority with no caller.
- `PL-10` (Low): noted only for cross-service contrast - `spray_field` writes an unvalidated `bookingId` while the plant gate validates it.

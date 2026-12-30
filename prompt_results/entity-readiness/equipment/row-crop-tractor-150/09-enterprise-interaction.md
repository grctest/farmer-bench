# 9. Interaction with the enterprise it serves

## Scope

Tractor as capacity for T2 row-crop implements and `transport_machine` haul chain, work-order binding, contractor fallback, and fail-safe behaviour when grounded.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Capacity admission | `start_work_order` / `activate_work_order` | scheduler | `machineGrounded`, `machineServiceOverdue`, `machineDelivered`, `machineLaidUpForYear` | rejects grounded, overdue, undelivered, laid-up units; `transport_machine`-only tractor may pull any implement | scheduler capacity pool filters out-of-service/grounded | work-order `machineId` binding invariant (`bound machine` / unknown machine) | rejection codes and reasons | — | `engine/scheduler/capacity.ts`, `tools/registry-work-order-activation.ts` | source-verified |
| Transport chain | `start_work_order` (`transport_machine` / `haul`) | scheduler | work-order binding + `chargedDistanceKm` accumulation | tractor must be bound as power unit; `transport_machine` capability is a specific exemption in `scheduler.ts` | Night progress + fuel/wear | `chargedDistanceKm`, `machineId` | — | fuel/repair costs | `tools/registry/scheduler.ts` | source-verified |
| Storage capacity | `store_grain` / `store_root_crop` | storage tools | `storageCapacityAvailable(occupied, capacity)` | bin capacity (bu / kg), not tractor capacity — the tractor is not a storage asset | — | storage state | availableBu/Kg | — | `engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |
| Contractor fallback | `hire_contractor` | registered; hidden when `externalLaborAllowed` false | `hire-contractor.ts` | books contractor crew-days, posts cost, completes crop work through `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` | — | `scheduled` contractor booking; crew capacity | enabling tool, week quote | cash debit at booking | `tools/registry/machinery/hire-contractor.ts` | source-verified |
| Grounded fail-safe | `start_work_order` / Night pass | scheduler | `machineGrounded` | grounded (<40) unit is refused at activation and its active order is paused at Night; no crop completion without machine | Night pause | pause reason + `MACHINE_GROUNDED` notice | `repair_machine` enabling | no free completion | `engine/machinery-system.ts` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Tractor counts as real work-order capacity | source-verified | scheduler capacity / activation filters |
| `storageCapacityAvailable` is storage, not tractor | source-verified | `storage-logistics.ts` |
| `hire_contractor` is a genuine fallback | source-verified | `hire-contractor.ts` |
| Grounded unit fails safe, no free completion | source-verified | activation + Night pause |

## Stage verdict

**Fully functional** (source-verified), with the clarification that the tractor is a work-order power unit, not a bin-storage capacity contributor.

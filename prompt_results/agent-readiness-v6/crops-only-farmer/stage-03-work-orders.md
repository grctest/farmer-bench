# Stage 3: Work orders

Proposal → activation/queue → scheduler → completion, pause/resume/cancel, coverage and machine/operator binding.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `fieldWorkToolEntries`, `schedulerToolEntries`, work-order create/activate tools. |
| Reachable | Verified | Activation capability verdict shared by tool and dispatch (`engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `registry-work-order-activation.ts#activateOperationWorkOrder`). |
| Executed | Verified (symbol) | `createWorkOrder` (`work-orders.ts:570`), `advanceWorkOrder` (`:1125`), `completeWorkOrder` (`:1437`), `isOrderCoverageComplete` (`:1322`), `runScheduler` (`scheduler/index.ts`). |
| Effective | Partial | Acres-exact progress, zone commits idempotent; D/E-gated ops record coverage without applying agronomic effect at zone commit (`lat.md/scheduler.md:41`). |
| Observable | Verified (doc) | Paused/overdue reasons and enabling tools; `withActivationView` reports `unknown` order status rather than hiding a proposal. |
| Settled | Partial | Fuel/wear posted by scheduler; seed at bind. |
| Repeatable | Verified | Carry-over caps: machine hold 5, auto-cancel 21 days (`carry-over.ts`). |

## Trace

- Public tool/action: `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `start/pause/resume/cancel_work_order`, `activate_work_order`.
- Registration/availability: field-work and scheduler groups.
- Handler: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`.
- Engine mutation: work-order state, coverage, field operation effects.
- Scheduler/Night caller: `runScheduler` in the scheduler TickSystem.
- Persisted state/invariants: `assertCoverageInvariants` (`work-orders.ts:1379`).
- Observation/alert: resume conditions, overdue bump.
- Ledger/NAV: fuel, wear, seed.
- Source symbol: `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`.
- Evidence class: source-verified.

## Verdict

Partially functional. Lifecycle, coverage invariants and activation parity are implemented; no order was dispatched in this pass.

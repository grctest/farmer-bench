# Stage 4 - Pivot B: acquire capacity

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `create_lease`, `buy_land`, `hire_worker`, `buy_machine`,
`activate_work_order`.

## Evidence matrix

| Gate | Result | Tool | Registration | Handler | Materialized state | Capacity / qualification | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `create_lease` | one entry, domain `leases`, phase `M/A/E` | lease handler | leased parcel + new field | rent from catalog band | `src/farmbench/tools/registry/leases.ts:395-520` | source-verified |
| Reachable | Pass | `create_lease` | parcel must exist (`UNKNOWN_PARCEL`), not already held (`ALREADY_HELD`), acres 0..parcel | binding authority is owner-only (`UNAUTHORIZED_BINDING`) | field id from `nextFieldId` | plant_field sees the field next call | `leases.ts:404-520` | source-verified |
| Exposed | Pass | `buy_land` | one entry | land purchase handler | owned parcel | cash / mortgage gate | `leases.ts:819-...` | source-verified |
| Exposed | Pass | `hire_worker` | one entry, domain `labor` | hire from the seeded market | worker in `labour.workers` | wage ask, specialty, shift hours | `src/farmbench/tools/registry/labor.ts`; `engine/labor-system.ts#createLaborSystem` | source-verified |
| Effective | Pass | worker onboarding | a hired hand enters the same labour system that the scheduler reads for operator qualification and the daily shift-hour cap | - | `workers[]` | `activate_work_order` reads employed workers | `engine/scheduler/index.ts`; `tools/registry-work-order-activation.ts:270-280` | source-verified |
| Exposed | Pass | `buy_machine` | one entry, domain `machinery` | dealer purchase with lead time | machine row with delivery day | activation checks `machineDelivered` | `src/farmbench/tools/registry/machinery.ts`; `registry-work-order-activation.ts:190-223` | source-verified |
| Exposed | Pass | `activate_work_order` | one entry, domain `scheduler` | binds machine + operator, capability verdict, fuel pre-flight | order `reserved`/`active` | `machineCapabilityVerdict`, owner-hours band | `src/farmbench/tools/registry/scheduler.ts:372-450`; `registry-work-order-activation.ts:130-1000` | source-verified |
| Effective | Pass | capacity readout | `get_action_capacity` reports the daily action budget from the labour system | read-only | - | - | `src/farmbench/engine/labor-system.ts` | source-verified |
| Recoverable | Pass | binding refusals | unknown machine, undelivered, out of service, no operator, exhausted operator, implement mismatch each return a specific code and leave state unchanged | `activateOperationWorkOrder` | - | - | `registry-work-order-activation.ts:163-313` | source-verified |

## Notes

- A newly hired worker is materially usable in the same run: the order
  activation reads `state.labour.workers`, and the scheduler's operator gate
  reads the same list.
- A newly leased parcel yields a real field id that `plant_field` accepts on
  the next call; no second registration step is needed.
- Nothing was executed; the "same run" property is a source-level
  consequence of shared state, not a runtime observation.

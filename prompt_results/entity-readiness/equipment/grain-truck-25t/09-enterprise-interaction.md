# Stage 9: Interaction with the enterprise it serves

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

Work-order binding reads the machine as real capacity through `capacityResourcesForState`/`machineCapabilityVerdict`; `storageCapacityAvailable` bounds the storage side; `hire_contractor` is a capacity substitute when the unit is out of service (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`).

## Entity-specific checks

- Grain cannot appear from a haul that never ran: completion mints the received lot under a deterministic id (L-<order>-ELEV) and blocks reposting.
- `storageCapacityAvailable` gates bin intake; elevator receiving is per-destination capacity (`remainingReceivingBu`).

## Findings

- `TR-DIST-FUEL` **Low** - Haul fuel uses one-way distance per load (Historical, not re-verified)
- `TR-QUEUE-IDLE` **Low** - Elevator queue wait is a time cost without a posted idle charge (Historical, not re-verified)

Back to the [pack index](../README.md).

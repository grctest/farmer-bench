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

- `no_till_coulter` (250 kg, 45,000c) and `precision_seed_meter` (40 kg, 85,000c) are validated factory options that require `plant` capability.
- Implement weight feeds the planting compaction input.

## Findings

- `PL8-OPTION-ONLY` **Medium** - No-till planting is only reachable through a factory option (Historical, not re-verified)

Back to the [pack index](../README.md).

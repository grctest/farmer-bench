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

- A lime pass updates persisted pH and nutrient pools and `phQualityFactor` then changes the crop decision path.
- `LIME_PH_CEILING` is the one hard booking block; sufficiency-band warnings stay advisory.

## Findings

- `LM-HOPPER` **Medium** - The 400 kg hopper is a weight stamp, not a per-pass tonnage cap (Historical, not re-verified)
- `LM-STALE-GATE` **Medium** - Stale lime and pH sufficiency are not hard booking gates (Historical, not re-verified)

Back to the [pack index](../README.md).

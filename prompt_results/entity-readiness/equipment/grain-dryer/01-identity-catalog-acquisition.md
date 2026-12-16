# Stage 1: Identity, catalog and acquisition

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

The dryer is `DryerState` on farm state with `capacityBuPerHour` and `fuelLitresPerBu`; the `grain_dryer_controller` is an automation asset bought through `buy_automation` (only `action`/`assetKind`/`kind`/`linkedId` keys). Batch actions are `src/farmbench/tools/registry/storage.ts#storageToolEntries`.

## Entity-specific checks

- `grain_dryer` appears once in `src/farmbench/catalog/data/equipment.json` (tier T1, 0 hp where stated, capabilities drying).
- Lead time is catalog-driven via `equipmentLeadTimeDays`; used units take 0 days and the order is refused with `LEAD_TIME_EXCEEDS_HORIZON` if it cannot deliver inside the year.
- Machine ids come from the persisted issued-id set (`nextMachineId`); a caller `machineId` is echoed in `ignoredArgs`.

## Findings

- `GD-ASSET-DEAD` **High** - The dryer fixed asset cannot be acquired, sold or valued (Historical, not re-verified)

Back to the [pack index](../README.md).

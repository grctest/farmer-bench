# Stage 3: Drying authority

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `dry_batch` through `manage_storage`; Night dryer controller | `src/farmbench/tools/registry/storage.ts` |
| Reachable | Wet lot, dryer capacity, fuel and cash | `src/farmbench/engine/drying.ts#planDryerBatch` |
| Executed | `dryGrainLot` rewrites moisture and resets the aging clock | `src/farmbench/engine/drying.ts:785` |
| Effective | Capped at `MAX_DRYER_BUSHELS_PER_CALL`; dry matter conserved | `drying.ts`; `lat.md/crop-operations.md#Hauling and storage` |
| Observable | Batch record with start/target moisture, hours, fuel, status | `src/farmbench/engine/drying.ts#recordFinishedDryingBatch` |
| Settled | Fuel and commercial fee post behind `dryerBatchOnceKey` | `src/farmbench/engine/drying.ts#dryerBatchOnceKey` |
| Repeatable | Once key blocks a second charge for the same batch | same |

## Trace and notes

- A moisture-removing batch resets the loss share, moves the moisture copy, restarts the day-based aging clock and drops the stale aeration equilibrium (`lat.md/crop-operations.md#Hauling and storage`).
- Heat damage applies only to accepted bushels on a partial pass, so overflow value stays intact.

Findings: none.

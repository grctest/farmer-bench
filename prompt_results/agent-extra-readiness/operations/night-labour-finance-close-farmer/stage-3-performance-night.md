# Stage 3 - Performance night

`src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` (`worker-performance.ts:270-331`).

## Position in the order

In `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:533-572`) the sequence is:

```
541  if (!delegationAdvanced) advanceDelegationNight
542  rollWorkerReliabilityNight
543  advanceWorkerPerformanceNight
...
```

For the hired-labour path, `advanceDelegationNight` already ran at `:664` and `delegationAdvanced` is true (`:1162-1165`), so performance runs immediately after delegation within the same Night. It is also inside the `labor` tick system, which precedes `finance` (`tick.ts:33-50`).

## What it consumes

It scores every settled task (`verified`/`done`/`failed`/`refused`) once per id using an EWMA (`:279-329`): `reviewed_ok` -> 1, `reviewed_bad` -> 0.3, failed unreviewed -> 0, refused -> 0.2, else work quality. It records rework and incident counts and a `lastScoredTaskId` watermark (`:285-293`, `:316-328`), then folds pending haul reviews (`:330`, `:340+`).

## What works

The performance pass is ordered after delegation and before finance close, is idempotent per task id, and its quality inputs are exactly the review states delegation just settled.

## What is missing

- A task failed for `unreviewed_critical` scores 0 even though the worker's work was never judged - the same fairness issue as F3 in [findings-and-fixes.md](findings-and-fixes.md).

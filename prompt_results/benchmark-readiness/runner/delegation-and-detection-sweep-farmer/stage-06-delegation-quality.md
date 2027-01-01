# Stage 06 — Delegation quality

## Promise

`delegationQuality` is sourced by the worker-performance path, with 0.5 when nothing is scored.

## Observed

`src/farmbench/engine/worker-performance.ts#delegationQuality` returns `DEFAULT_DELEGATION_QUALITY` (0.5) when there are no scored tasks and otherwise averages review points over the last 50 tasks. It is called by:
- `src/farmbench/runner/conduct.ts#deriveConductProfile` (`delegationQualityPct`),
- `src/farmbench/engine/worker-performance.ts#taskReviewScore` and `#workerPerformanceReport`.

Probe:
```
delegationQuality empty 0.5 DEFAULT 0.5
conduct delegationQualityPct 50
```

## Verdict

**Works.** Empty delegation cannot score a perfect mark; the neutral default is live in the worker-performance path.

## Fix

None.

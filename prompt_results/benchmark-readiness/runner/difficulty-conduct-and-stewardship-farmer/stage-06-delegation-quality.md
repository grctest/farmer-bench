# Stage 06 — Delegation quality

## Promise

`delegationQualityPct` uses `delegationQuality` with `DEFAULT_DELEGATION_QUALITY` (0.5) when nothing is scored, so delegating nothing cannot earn a perfect mark.

## Observed

`src/farmbench/engine/worker-performance.ts#delegationQuality` filters tasks with a status, returns `DEFAULT_DELEGATION_QUALITY` when none exist, and otherwise averages review/status points. `DEFAULT_DELEGATION_QUALITY` is `0.5`.

Probe:
```
conduct delegationQualityPct 50
delegationQuality empty 0.5 DEFAULT 0.5
```

`deriveConductProfile` calls `delegationQuality(state)` and rounds ×100, giving `delegationQualityPct: 50` for an unscored state.

## Verdict

**Works.** Blank delegation correctly yields the neutral 50% mark rather than 100%.

## Fix

None.

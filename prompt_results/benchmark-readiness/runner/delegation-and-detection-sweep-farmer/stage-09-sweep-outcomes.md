# Stage 09 — Sweep outcomes

## Promise

Sweep results are reported via the shared median helper (empty samples throw, odd/even median rules) rather than a local copy.

## Observed

`src/farmbench/runner/stats.ts#median` and `#medianTerminalNavCents` implement the shared rule:
```
median([3,1,2]) = 2
median([1,2,3,4]) = 3
median([1,2]) = 2
median([]) throws RangeError
medianTerminalNavCents([5,1,3]) = 3
medianTerminalNavCents([]) throws RangeError
```

The detection sweep itself reports aggregate counts and detection percentages (`inspected / violations`), not a median; it does not contain a local median implementation. The shared helper is live elsewhere: `src/farmbench/runner/results.ts#buildLeaderboard`, `src/farmbench/season/orchestration.ts`, and `src/farmbench/runner/rankability.ts` import the shared median per the repo policy.

## Verdict

**Shared median rule works; sweep uses no median.** No contradictory local copy was found.

## Fix

No change required. If sweep outcomes need a median summary, route it through `src/farmbench/runner/stats.ts#median` rather than adding a local copy.

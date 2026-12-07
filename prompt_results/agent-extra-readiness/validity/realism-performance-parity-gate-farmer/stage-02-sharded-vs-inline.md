# Stage 2 — Sharded versus inline

Do the `workers: 0` fallback and the `workers: 1` sorted-merge path produce
bit-identical state?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Sync fallback | `nightCloseSync` → `referenceNightClose` | `src/farmbench/engine/spatial/parallel/pool.ts:47-58` |
| Reference reduction order | one running `acc` across the whole raster in cell order | `src/farmbench/engine/spatial/parallel/kernels.ts:60-76` |
| Sharded reduction order | per-shard partials, then `mergeScalarPartials` sums in key order | `src/farmbench/engine/spatial/parallel/shards.ts:125-131` |
| Parity assertion | `Object.is(syncClose.value, shardedClose.value)` | `src/farmbench/validity/performance.ts:441`
| Docs claim | "bit-identical" | `lat.md/validity.md#Performance profile evidence` |

## Trace

- Tool/schema: `NightCloseInput` → `NightCloseResult`.
- Registration/availability: `runPerformanceProfile` exercises shard counts 1,2,4,8
  (`performance.ts:435-456`).
- Handler: `nightCloseShardedInline` (`pool.ts:66`).
- Engine mutation: none (pure reduction).
- Scheduler/Night caller: live Night close is a different path
  (`lat.md/validity.md#Performance profile evidence`); these are bench-only.
- Persisted state/invariants: parity recorded in `NightCloseParity`.
- Observation/alert: a parity failure is a `comparePerformanceProfile` failure.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline`.
- Evidence class: source-verified (arithmetic reasoning only).

Verdict: **Partially functional**. At `shardCount=1` the two are trivially
equal; at `>1` the summation trees differ, so equality is not guaranteed. See
F17-1.

# Gate 5 — Persistent (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Care stamps | `lastPruneYearIndex/Day`, `lastThinYearIndex/Day` (`perennial-blocks.ts:466-467,515-517`) | source-verified | Pass |
| Yield history bound | `MAX_BLOCK_YIELD_HISTORY = 4`, `.slice(-4)` (`233,589-596,808-811`) | source-verified | Pass |
| Block age | `yearIndex - establishedYearIndex + 1` (`863,1284,1348`) | source-verified | Pass |
| Structure condition/resale | Monthly `-0.5` per 30 days (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`; `machinery.ts:521-533`) | source-verified | Pass |
| Frost injury | Persisted, cleared only by paid prune (`perennial-blocks.ts:456-472,608-630`) | source-verified | Pass |
| Unharvested status | No marker written at skip time; `recordBlockSkippedYear` (`773-815`) has no caller; markers only backfilled at next harvest (`822-847`) | source-verified | Gap |

## Year-boundary arithmetic
365 days → 12 wear events → condition 94, resale ≈94% of establishment. Year-keyed care stamps
do not reset; next year's factor re-applies ×0.85 until pruned (`1286`).

## Gate verdict
**Partial.** Stamps, history, age, condition and frost injury persist; a skipped bearing year
is not durable on its own.

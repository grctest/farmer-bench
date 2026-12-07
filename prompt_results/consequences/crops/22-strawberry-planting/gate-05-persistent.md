# Gate 5 — Persistent (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Care stamps | `lastPruneYearIndex/Day`, `lastThinYearIndex/Day` (`perennial-blocks.ts:466-467,515-517`) | source-verified | Pass |
| Yield history bound | `MAX_BLOCK_YIELD_HISTORY = 4`, `.slice(-4)` (`233,589-596,808-811`) | source-verified | Pass |
| Block age | `yearIndex - establishedYearIndex + 1` (`863,1284,1348`) | source-verified | Pass |
| Structure condition/resale | Monthly `-0.5` per 30 days (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`; `machinery.ts:521-533`) | source-verified | Pass |
| Frost injury | Persisted, cleared only by paid prune (`perennial-blocks.ts:456-472,608-630`) | source-verified | Pass |
| Provisional tags | Stored on the inventory lot at harvest (`947-963`); inventory is not reset by rollover | source-verified | Pass |
| Unharvested status | No marker at skip time; `recordBlockSkippedYear` (`773-815`) uncalled; only backfilled at next harvest (`822-847`) | source-verified | Gap |

## Year-boundary arithmetic
365 days → 12 wear events → condition 94, resale ≈94%. Care stamps are year-keyed; the
provisional lot tags persist until the lot is sold or disposed. A second season is age 2 → factor
clamped at 1.2.

## Gate verdict
**Partial.** Stamps, history, age, condition, frost injury and provisional tags persist; a
skipped year is not durable on its own.

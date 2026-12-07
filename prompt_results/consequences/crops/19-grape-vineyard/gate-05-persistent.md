# Gate 5 — Persistent (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Care stamps | `lastPruneYearIndex`, `lastPruneDay`, `lastThinYearIndex`, `lastThinDay` persisted on `perennialBlock` (`perennial-blocks.ts:466-467,515-517`) | source-verified | Pass |
| Yield history bound | `MAX_BLOCK_YIELD_HISTORY = 4`; append then `.slice(-4)` (`perennial-blocks.ts:233,589-596,808-811`) | source-verified | Pass |
| Block age | Derived from persisted `establishedYearIndex` (`perennial-blocks.ts:863,1284,1348`) | source-verified | Pass |
| Structure condition/resale | Monthly wear `condition - 0.5` every 30 days for every structure, resale recomputed from stable basis (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`, `machinery.ts:521-533`) | source-verified | Pass |
| Frost injury | `frostInjuryPct`/`lastFrostInjuryYearIndex` persisted; cleared only by paid prune (`perennial-blocks.ts:456-472,608-630`) | source-verified | Pass |
| Unharvested status | No persisted marker is written when a bearing year is skipped; `recordBlockSkippedYear` (`773-815`) has no caller. Markers are backfilled only at the *next* `harvestBlock` (`822-847,919-936`) | source-verified | Gap |

## Year-boundary arithmetic
- 365 days → 12 monthly wear events (`day % 30 === 0`) → structure condition `100 - 6 = 94`,
  resale `≈94%` of establishment basis.
- Care stamps are year-indexed (`clock.yearIndex`), so they do not reset at rollover; the next
  year's factor sees last year's stamps as "not this year" and re-applies the ×0.85 prune term
  until the block is pruned again (`perennial-blocks.ts:1286`).

## Gate verdict
**Partial.** Care stamps, history, age, condition and frost injury persist. A skipped bearing
year leaves no durable marker unless the block is harvested again later, so "skipped" is not
truly persistent on its own.

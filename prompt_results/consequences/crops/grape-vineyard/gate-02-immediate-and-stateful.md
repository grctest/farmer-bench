# Gate 2 — Immediate and stateful (grape)

Verdict: **Pass (source-derived; not re-probed).**

- `establishBlock` (`src/farmbench/engine/perennial-blocks.ts:398`) persists the block and books establishment once; `perennialBlockValueCents` (279) values the NAV structure.
- `pruneBlock`/`thinFruit` persist `lastPruneYearIndex`, `lastThinYearIndex`, `cropLoadPct` through `applyBlockWork` (612).
- `harvestBlock` (962) persists a `yieldHistory` entry, stamps `lastPerennialHarvestYearIndex` and mints the fruit lot graded by `perennialBlockFactor`.
- Winter injury persists (`recordBlockWinterInjury`, read at 1480-1483).

A notice alone is never counted. Evidence: source-verified.

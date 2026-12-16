# Gate 2 — Immediate and stateful (apple)

Verdict: **Pass (source-derived; not re-probed).**

- `establishBlock` (`src/farmbench/engine/perennial-blocks.ts:398`) persists the block on the field and books the establishment cash/ledger once; `perennialBlockValueCents` (279) values the `PERENNIAL-<fieldId>` structure at establishment cost.
- `pruneBlock`/`thinFruit` persist `lastPruneYearIndex`, `lastThinYearIndex` and `cropLoadPct` via `applyBlockWork` (612).
- `harvestBlock` (962) persists a `yieldHistory` entry (`recordBlockYield`, 648), marks `lastPerennialHarvestYearIndex`, and mints the `FRUIT-<fieldId>-<year>` lot with grade from `perennialBlockFactor`.
- Winter injury is persisted (`recordBlockWinterInjury`, read by `perennialBlockFactor:1480-1483`).

A notice alone (alert) is never counted as an effect. Evidence: source-verified.

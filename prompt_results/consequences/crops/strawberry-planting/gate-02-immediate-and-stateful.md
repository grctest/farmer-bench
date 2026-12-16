# Gate 2 — Immediate and stateful (strawberry)

Verdict: **Pass (source-derived; not re-probed).**

- `establishBlock` (`src/farmbench/engine/perennial-blocks.ts:398`) persists the block and books establishment once; `perennialBlockValueCents` (279) values the NAV structure.
- `pruneBlock`/`thinFruit` persist care stamps and `cropLoadPct` via `applyBlockWork` (612).
- `harvestBlock` (962) persists a `yieldHistory` entry, stamps `lastPerennialHarvestYearIndex` and mints a provisional lot: `provisional: true`, `provisionalConstantId`, `provisionalHaircutPct` (`fastBearingProvisionalHaircutPct`, 217-231), `provisionalUnhaircutValueCents` (1054-1079).
- Winter injury persists (`recordBlockWinterInjury`, read at 1480-1483).

A notice alone is never an effect. Evidence: source-verified.

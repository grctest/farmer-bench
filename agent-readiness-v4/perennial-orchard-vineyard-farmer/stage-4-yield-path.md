# Stage 4 — Yield path

**Current state: works, with one cosmetic factor gap (V3-01).**

`record_block_yield` is exposed and bounded, with `yieldScore`/`trainingSystem`/`cropLoadPct`/`lotId` in the common fallback keys (N-03 FIXED). `perennialBlockFactor` combines age, pruning (`×0.85`), crop load (capped penalty), biennial bearing, a deterministic phase and a bounded clamp that can exceed 1 (S-04 FIXED). Quality therefore changes with care.

**Gap (V3-01).** `TRAINING_SYSTEM_FACTORS` (yield/cost multipliers) is referenced only in the tool registry for display (`src/farmbench/tools/registry/perennial-blocks.ts:270-274`), never in `harvestBlock` or `establishBlock`; the chosen training system has no measured effect on yield or cost. **Fix:** apply `yieldFactor` to harvest quantity and `costFactor` to establishment cost/value in the engine. Source-verified, runtime not re-probed.

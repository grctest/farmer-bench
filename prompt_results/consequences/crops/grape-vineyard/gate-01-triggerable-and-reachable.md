# Gate 1 — Triggerable and reachable (grape)

Verdict: **Pass (source-derived; not re-probed).**

- Establishment: `establish_perennial_block` → `establishBlock` (`src/farmbench/engine/perennial-blocks.ts:398`) with a training system (`isTrainingSystem`, `TRAINING_SYSTEMS:234`); registered in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, dispatched by `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Care: `prune_perennial_block` → `pruneBlock` (512), `thin_perennial_fruit` → `thinFruit` (566), windowed by `inWindow` (355) and capped by `perennialCapacityGate`.
- Harvest: `harvest_perennial_block` → `harvestBlock` (962), refused `NOT_BEARING` until age 3.
- Removal/sale: `remove_perennial_block` → `removeBlock` (1325); `sell_perennial_fruit` → `sellPerennialFruitLot` (1125).
- Frost/winter exposure: `winterInjuryStampedField` from `src/farmbench/engine/agronomy.ts:1370`, using `FROST_CROP_HARDINESS_C` and the provisional list (`src/farmbench/engine/water-rights.ts:1203-1205`).

Persisted state: block, structure, fruit lot. Observation: `perennialBlockAlerts` (`perennial-blocks.ts:1638`), `perennialBlockView` (1514), `get_perennial_status` (`tools/registry/perennial-blocks.ts:612`). Recovery: paid prune/thin/harvest/sell/remove. Buyer/disposal: `sellPerennialFruitLot`/`disposePerennialFruitLot`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.

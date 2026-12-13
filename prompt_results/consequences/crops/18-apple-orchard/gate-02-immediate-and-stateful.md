# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `establish_perennial_block`, `harvest_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit` |
| Handler | `establishBlock`, `harvestBlock`, `pruneBlock`, `thinFruit` (`src/farmbench/engine/perennial-blocks.ts`) |
| Engine mutation | Establish writes `perennialBlock` (cropId, training, `cropLoadPct: 65`, empty history), appends structure, posts capital. Prune writes `lastPruneYearIndex/Day/SeasonStartYear` and clears injury. Thin writes `lastThinYearIndex/Day` and `cropLoadPct`. Harvest writes a fruit lot, a yield-history entry, skipped-year markers and `lastPerennialHarvestYearIndex`. |
| Persisted before/after | Before: no block. After establish: block + structure at condition 100 + cash −1,800,000¢/ac × acres × training cost factor. After harvest: inventory lot and history. |
| Ledger/NAV | Capital is an `equipment` debit and cash credit; NAV carries the structure resale. Sale moves inventory to `crop_sales`. |
| Exact source symbol | `establishBlock`, `applyBlockWork`, `harvestBlock` |
| Evidence class | source-verified |

First effects are persisted block, structure, inventory and ledger state, not notices.

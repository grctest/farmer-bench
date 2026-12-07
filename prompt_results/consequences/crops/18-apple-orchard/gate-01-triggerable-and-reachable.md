# Gate 1 — Triggerable and reachable

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Element | Evidence |
|---|---|
| Establish block | `establish_perennial_block` → `establishBlock` (`perennial-blocks.ts`); profile `apple` (`:86`) |
| Prune | `prune_perennial_block` → `pruneBlock` (`:431`), dormant window 350–70 |
| Thin | `thin_perennial_fruit` → `thinFruit` (`:478`), window 100–160 |
| Harvest | `harvest_perennial_block` → `harvestBlock` (`:855`) |
| Sell | `sell_perennial_fruit` → `sellPerennialFruitLot` (`:1000`) |
| Remove | `remove_perennial_block` → `removeBlock` (`:1193`) |
| Status | `get_perennial_status`, `get_perennial_profiles` (`tools/registry/perennial-blocks.ts`) |

Every omission, late care, overload, skipped harvest and removal reaches a public tool. `plant_crop` with `apple` is correctly unreachable (not a catalog id). **Verdict: pass (source-verified).**

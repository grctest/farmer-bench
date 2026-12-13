# Gate 1 — Triggerable and reachable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield`, `sell_perennial_fruit`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles` (`src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`) |
| Registration/availability predicate | `apple` is a `PERENNIAL_PROFILES` key and `isPerennialCropId` accepts it; tools take `fieldId` + `cropId`/`trainingSystem` aliases |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `sellPerennialFruitLot`, `removeBlock` (`src/farmbench/engine/perennial-blocks.ts`) |
| Engine mutation | Block state on `field.perennialBlock`, structure `PERENNIAL-<fieldId>`, inventory `FRUIT-<fieldId>-<year>`, ledger postings |
| Scheduler/Night caller | No work order: synchronous tools. Night winter-injury caller `winterInjuryStampedField` in `src/farmbench/engine/agronomy.ts` |
| Persisted state | `perennialBlock`, structure condition/resale, yield history (max 4), `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, field history |
| Observation/alert | `perennialBlockAlerts` (prune, thin, frost injury, disease, unharvested), `perennialBlockView`, `get_perennial_status` |
| Recovery action | Dormant prune clears frost injury; removal at resale; paid disposal |
| Buyer/disposal gate | `sellPerennialFruitLot` (refuses `sample`, lien guard), `disposePerennialFruitLot` (2,500¢ flat) |
| Ledger/NAV settlement | Establishment `equipment`/`cash`; prune/thin `labor`/`cash`; sale `cash`/`crop_sales`; removal `cash`/`equipment`; disposal `losses`/`cash` |
| Exact source symbol | `PERENNIAL_PROFILES.apple`, `establishBlock`, `harvestBlock`, `sellPerennialFruitLot` |
| Evidence class | source-verified |

Every failure row (missed prune, late thin, overload, skipped harvest, refused grade, removal) is reachable from a public tool.

# Gate 1 — Triggerable and reachable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield`, `sell_perennial_fruit`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles` |
| Registration/availability predicate | `strawberry` is a `PERENNIAL_PROFILES` key accepted by `isPerennialCropId` (`src/farmbench/tools/registry/perennial-blocks.ts`) |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `sellPerennialFruitLot`, `removeBlock` |
| Engine mutation | `field.perennialBlock`, `PERENNIAL-<fieldId>` structure, `FRUIT-<fieldId>-<year>` lot (provisional fields), ledger |
| Scheduler/Night caller | Synchronous tools; Night winter-injury stamp via `winterInjuryStampedField` (`src/farmbench/engine/agronomy.ts`) |
| Persisted state | Block, structure, four-entry history, year marks, provisional lot fields |
| Observation/alert | `perennialBlockAlerts`, `perennialBlockView` |
| Recovery action | Prune, thin, removal, paid disposal |
| Buyer/disposal gate | `sellPerennialFruitLot`, `disposePerennialFruitLot` |
| Ledger/NAV settlement | `equipment`/`cash`, `labor`/`cash`, `cash`/`crop_sales`, `cash`/`equipment`, `losses`/`cash` |
| Exact source symbol | `PERENNIAL_PROFILES.strawberry`, `FAST_BEARING_PERENNIAL_PROVISIONAL`, `harvestBlock` |
| Evidence class | source-verified |

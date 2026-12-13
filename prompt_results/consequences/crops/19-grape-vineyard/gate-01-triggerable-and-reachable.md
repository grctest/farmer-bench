# Gate 1 — Triggerable and reachable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `record_block_yield`, `sell_perennial_fruit`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles` |
| Registration/availability predicate | `grape` is a `PERENNIAL_PROFILES` key accepted by `isPerennialCropId`; tools accept `fieldId` plus `cropId`/`trainingSystem` aliases (`src/farmbench/tools/registry/perennial-blocks.ts`) |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `sellPerennialFruitLot`, `removeBlock` |
| Engine mutation | `field.perennialBlock`, structure `PERENNIAL-<fieldId>`, fruit inventory `FRUIT-<fieldId>-<year>`, ledger |
| Scheduler/Night caller | Synchronous tools; Night winter-injury stamp via `winterInjuryStampedField` in `src/farmbench/engine/agronomy.ts` |
| Persisted state | Block, structure condition/resale, four-entry yield history, harvest/removal year marks, field history |
| Observation/alert | `perennialBlockAlerts`, `perennialBlockView` |
| Recovery action | Dormant prune, thin, removal at resale, paid disposal |
| Buyer/disposal gate | `sellPerennialFruitLot`, `disposePerennialFruitLot` |
| Ledger/NAV settlement | `equipment`/`cash` at establishment; `labor`/`cash` care; `cash`/`crop_sales` sale; `cash`/`equipment` removal; `losses`/`cash` disposal |
| Exact source symbol | `PERENNIAL_PROFILES.grape`, `establishBlock`, `harvestBlock` |
| Evidence class | source-verified |

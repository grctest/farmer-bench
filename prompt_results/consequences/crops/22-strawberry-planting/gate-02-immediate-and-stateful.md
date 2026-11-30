# Gate 2 — Immediate and stateful (strawberry)

The first material effect of every reachable strawberry action changes persisted block, structure, lot, ledger or cash state; a notice alone is never the effect.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Establish, prune, thin, harvest, sell, remove tools with field/block/lot args | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | `isPerennialCropId` / `isTrainingSystem` validation; `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `FIELD_OCCUPIED` rejections | `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId`, `#isTrainingSystem`, `#establishBlock` |
| Handler | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock` | `src/farmbench/engine/perennial-blocks.ts#establishBlock` et al. |
| Engine mutation | Block patch via `applyBlockWork`; lot mint with provisional tags; structure release; inventory consumption | `src/farmbench/engine/perennial-blocks.ts#applyBlockWork`, `#harvestBlock`, `#removeBlock` |
| Scheduler/Night caller | Nightly wear writes down `resaleValueCents`; no silent same-tick reset of stamps or history | `src/farmbench/engine/perennial-blocks.ts#removeBlock` (salvage reads worn resale) |
| Persisted state | `perennialBlock` stamps/load/history; `PERENNIAL-<fieldId>` structure at condition 100; `FRUIT-<fieldId>-<year>` lot; cash | `src/farmbench/engine/perennial-blocks.ts#blockStructureId`, `#perennialBlockValueCents` |
| Observation/alert | `perennialBlockView` exposes age, load, stamps, next tool; `get_perennial_status` surfaces block state | `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`, `#perennialQualityFactorForField` |
| Recovery action | Same tools re-enter: prune/thin patch stamps, harvest mints lot, sell converts lot to cash | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#harvestBlock` |
| Buyer/disposal gate | `sellPerennialFruitLot` enforces `NO_SUCH_LOT`, lien release, `INVALID_SALE` before any cash | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` |
| Ledger/NAV settlement | Establishment debits equipment/credits cash; care debits labor; sale debits cash/credits crop_sales; removal credits salvage | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#accountBalanceCents` |

Skipped harvest persists as absence (no lot, no record, no penalty) — the statefulness
of action paths is complete; the missing omission-penalty is a gate-7/8 gap, not a
statefulness failure.

Verdict: **Fully functional**

Evidence class: source-verified

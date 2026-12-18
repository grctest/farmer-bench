# Stage 5 — Operation and capacity

**Stage verdict: Partially functional.** The 1000 bu bin fills/holds/draws integer bushels with capacity conservation, wet clock, shrink and mixing effects. There is no registered `draw_grain` work order, `store_grain`/`move` do not debit owner/hired hours, and an overfull bin is rejected with `queued:false` rather than a queued work order.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Fill bounded by persisted capacity; overfill leaves state unchanged | `storage.ts#store_grain:2530-2534, 2635-2651` | source-verified |
| Wet-holding countdown starts at bin entry from harvest hours | `storage.ts:2718-2758`; `storage-logistics.ts#advanceWetHoldingClocks:796-846` | source-verified |
| Night shrink removes integer bushels; mixing share adds loss | `storage-logistics.ts#grainQualityDecayBu:992-1015`, `#binSpoilageLossBu:1245-1262`; `market-system.ts:665-683` | source-verified |
| Two-point mixing limit triggers share via the `move` path | `storage.ts#moveStorageLot:1868-2096`; `market-system.ts:633-641, 665-671` | source-verified |
| Capacity block is a rejection, not a queue; enables `build_structure` | `storage.ts#storageCapacityWorkOrderBlock:130-143` | source-verified |
| No `draw_grain` registered tool; drawing is sale or `manage_storage move` | `TOOL_REGISTRY` tool names (`structures.ts:187-193`, `storage.ts:2344-2406`); `STORAGE_WORK_ORDER_OPERATIONS.draw` is a label only (`storage.ts:125-128`) | source-verified |
| Lot quantity conserved by transfer/consume helpers | `storage-logistics.ts#transferGrainLot:920-958`, `#consumeInventoryQuantity:873-918` | source-verified |
| Inventory bound checked at every tick by invariants | `invariants.ts#assertStorageAssignments:809-901`; `tick.ts:116-118` | source-verified |

## Complete trace

- **Exposed.** `store_grain`, `manage_storage.move` and `sell_product`/grain sale tools are provider-visible (source-verified).
- **Reachable.** A harvested bu lot with a grain profile, cash and an assigned structure is sufficient; no hidden certification gate (source-verified).
- **Executed.** `store_grain` checks id existence, failed-structure guard, profile, unit, capacity, moisture validity and mixing before a single inventory write (`storage.ts:2416-2786`). `moveStorageLot` re-homes with capacity check (`storage.ts:1964-2016`) — source-verified.
- **Effective.** `advanceWetHoldingClocks` advances persisted `wetHoldingHours` and emits `WET_HOLDING_LIMIT` notices (`market-system.ts:528-547`); `grainNightShrinkLoss` + heating remove bushels (`:665-683`); per-lot `storageQuality.storageLossPct` accumulates (`:722-736`). All integer-quantized (source-verified).
- **Observable and recoverable.** `get_storage_status` publishes `used/free/occupied`, holding and risk slices (`observe-views-slices.ts:127-253`); capacity rejection discloses `capacityShortfallBu`, `operation`, `enablingTool: build_structure`, `queued:false` (`storage.ts:2635-2651`); overflow move discloses `overflowHaul` with ranked buyers (`:1970-2014`) (source-verified).
- **Settled and durable.** Rejections return the original `state` object (no cash/condition/inventory change) (`storage.ts:2578-2593, 2635-2651`). `postOnceKeyedLedgerEntry` prevents double isolation cost (`storage.ts:2043-2063`) (source-verified).
- **Repeatable and economical.** Capacity and occupancy recalculated from persisted lots each call (source-verified). Economics not probed.

## Gap

**GB-FILL-DRAW-LABOUR (Medium).** The prompt requires fill/draw work orders that bind owner/hired hours and queue on capacity/labour limits. Source has no `draw_grain` tool and no labour debit on `store_grain` or `manage_storage move`; `STORAGE_WORK_ORDER_OPERATIONS.draw` is only a disclosure label and `storageCapacityWorkOrderBlock` explicitly sets `queued:false` with `build_structure`. Fix and paired scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [index](README.md).

# Gate 9 — Settled and durable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Establish, care, harvest, sale, removal, disposal |
| Handler | `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `disposePerennialFruitLot` |
| Duplicate guards | Field-level `lastPerennialHarvestYearIndex` survives block removal; block-level history check; duplicate lot id `DUPLICATE_LOT`; prune season and thin year guards; structure removal is one-way |
| Ledger | Balanced postings: establishment `equipment`/`cash`, care `labor`/`cash`, sale `cash`/`crop_sales`, removal `cash`/`equipment`, disposal `losses`/`cash` |
| Inventory | Sale and disposal both consume the lot exactly once via `consumeInventoryQuantity` |
| Replay | Same-year harvest/removal marks and duplicate lot ids make a replay a refusal, not a second posting |
| NAV | `computeNav` reads cash, inventory and the structure resale; removal credits only carried resale |
| Exact source symbol | `postLedgerEntry`, `removeBlock`, `harvestBlock` |
| Evidence class | source-verified |

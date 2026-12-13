# Gate 9 — Settled and durable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Establish, care, harvest, sale, removal, disposal |
| Handler | `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `disposePerennialFruitLot` |
| Duplicate guards | Field-year harvest mark, block history check, unique lot id, prune-season and thin-year guards |
| Ledger | Balanced double entries for every action |
| Inventory | Sale/disposal consume the lot once |
| Replay | Year marks and lot ids turn a replay into a refusal |
| NAV | `computeNav` reads cash, inventory and structure resale; removal credits carried resale only |
| Exact source symbol | `postLedgerEntry`, `harvestBlock`, `removeBlock` |
| Evidence class | source-verified |

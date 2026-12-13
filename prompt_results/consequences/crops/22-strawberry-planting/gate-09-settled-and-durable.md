# Gate 9 — Settled and durable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Establish, care, harvest, sale, removal, disposal |
| Handler | `applyBlockWork`, `harvestBlock`, `sellPerennialFruitLot`, `removeBlock`, `disposePerennialFruitLot` |
| Duplicate guards | Field-year harvest mark, history check, unique lot id, prune-season/thin-year guards |
| Ledger | Balanced postings for every action |
| Inventory | Sale/disposal consume once |
| Replay | Year marks and lot ids make replay a refusal |
| NAV | `computeNav` reads cash, inventory and structure resale; removal credits carried resale |
| Exact source symbol | `postLedgerEntry`, `harvestBlock`, `removeBlock` |
| Evidence class | source-verified |

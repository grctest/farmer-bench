# Gate 9 — Settled and durable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Cut completion, settlement, disposal, cooler Night |
| Handler | `applyFlowerHarvestCompletion`, `postFlowerCutLabour`, `settleFloristDemand`, `disposeFlowerLot`, `postFlowerCoolerOperatingCost` |
| Duplicate guard | Cut labour once per `(cropId, yearIndex, cut, scope)` key; settlement once per `${year}:${crop}:${day}`; cooler cost per Night |
| Ledger | Balanced postings: labour (`labor`/`cash`), sale (`cash`/`crop_sales`), disposal (`losses`/`cash`), cooler operating cost |
| Inventory removal | Sold bunches removed; leftover of touched lots culled, not duplicated |
| Replay | Persisted keys make a repeated cut/settlement a no-op |
| NAV | `computeNav` reads cash and inventory; settlement is immediate cash, no phantom receivable |
| Exact source symbol | `flowerCutPostingKey`, `postLedgerEntry`, `settleFloristDemand` |
| Evidence class | source-verified |

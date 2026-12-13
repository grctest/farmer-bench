# Gate 9 — Settled and durable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Flower cut completion; `settle_florist_demand`; disposal; cooler energy Night |
| Handler | `applyFlowerHarvestCompletion`, `postFlowerCutLabour`, `settleFloristDemand`, `disposeFlowerLot`, `postFlowerCoolerOperatingCost` |
| Duplicate-completion guard | Cut labour uses once-per `(cropId, yearIndex, cut, scope)` posting key (`flowerCutPostingKey`); demand settlement uses once-per `${yearIndex}:${cropId}:${day}` key and is checked before posting; cooler cost posts per Night |
| Ledger | Balanced double entries: cut labour (`labor`/`cash`), sale (`cash`/`crop_sales`), disposal (`losses`/`cash`), cooler (`cash` credits) |
| Inventory removal | Sold bunches removed; leftover of touched lots culled rather than duplicated |
| Replay | Posting keys and persisted settlement rows make a replay of the same cut/settlement a no-op |
| NAV | `computeNav` reads cash and inventory; no uncounted receivable is minted (settlement pays cash immediately) |
| Exact source symbol | `flowerCutPostingKey`, `settleFloristDemand`, `postLedgerEntry` |
| Evidence class | source-verified |

A second cut of the same ordinal in the same year for the same field/zone cannot double-post wages; a second settlement on the same day is refused.

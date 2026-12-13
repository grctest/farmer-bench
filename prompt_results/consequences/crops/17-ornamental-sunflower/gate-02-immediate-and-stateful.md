# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `harvest_crop` on a flowering in-window stand; `hold_flowers`; `settle_florist_demand` |
| Handler | `applyFlowerHarvestCompletion`, `holdFlowers`, `settleFloristDemand` |
| Engine mutation | First effect is `flowerCutting.cutsThisYear + 1` and either a stand reset (`planted`, GDD 0, quality 1) or stand clearing on the third cut, plus a bunch lot `FL-<orderId>` with an integer quantity and `FlowerQualityState`; hold stamps cooler setpoints; settlement reduces lots and appends a demand row |
| Persisted before/after | Before: flowering, cuts 0, no lot. After cut 1: cuts 1, stand reset, one 8-stem/bunch lot. After hold: cooler id, 3.5 °C, 92.5 % RH. After settlement: quantity reduced, key `${year}:${crop}:${day}` |
| Ledger/NAV | Cut labour debit, cooler energy, sale `cash`/`crop_sales`, disposal `losses` |
| Exact source symbol | `applyFlowerHarvestCompletion`, `postFlowerCutLabour`, `settleFloristDemand` |
| Evidence class | source-verified |

The first material effect is persisted stand and inventory state, not a notice.

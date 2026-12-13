# Gate 2 — Immediate and stateful

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `harvest_crop` on a flowering in-window flower stand; `hold_flowers`; `settle_florist_demand` |
| Handler | `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts`), `holdFlowers` (`src/farmbench/tools/registry/storage.ts`), `settleFloristDemand` (`src/farmbench/engine/flower-enterprise.ts`) |
| Engine mutation | First persisted effect is the stand's `flowerCutting.cutsThisYear + 1` (or stand cleared on the final cut) plus an inventory lot `FL-<orderId>` with integer bunch quantity and a `FlowerQualityState`; hold stamps `storageStructureId`, `holdingTempC`, `holdingRhPct`; settlement removes/reduces lots and appends a demand settlement row |
| Persisted before/after | Before: stand flowering, cuts 0, no lot. After cut 1: cuts 1, stand reset to `planted` with zero GDD and quality 1, one bunch lot. After hold: lot linked to cooler with setpoints. After settlement: lot quantity reduced, leftover culled, settlement key `${year}:${crop}:${day}` |
| Ledger/NAV | Cut labour debit; cooler energy/handling; florist sale cash debit / `crop_sales` credit; disposal `losses` debit |
| Exact source symbol | `applyFlowerHarvestCompletion`, `postFlowerCutLabour`, `settleFloristDemand` |
| Evidence class | source-verified |

No instant reset: a non-final cut resets the stand to `planted` but preserves the cut counter and increments it; the final cut clears the stand and writes one field-history row.

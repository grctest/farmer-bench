# Gate 1 — Triggerable and reachable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_crop`, `irrigate_field`, `harvest_crop` (flower branch), `hold_flowers`, `settle_florist_demand`, `dispose_florist_lot`, direct-channel sales |
| Registration/availability predicate | Flower tools in `src/farmbench/tools/registry/diversification.ts` and `src/farmbench/tools/registry/storage.ts`; harvest booking in `src/farmbench/tools/registry-work-order-harvest.ts` |
| Handler | `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts`), `holdFlowers`, `settleFloristDemand`, `disposeFlowerLot` |
| Engine mutation | `flowerCutting.cutsThisYear`, inventory bunch lots, `storageQuality.flowerQuality`, demand settlements, ledger |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts` for harvest; `advanceStoredCropQuality` and cooler cost during Night |
| Persisted state | Stand cut cycle, field history, lot grade/quality, demand rows, cooler stamps |
| Observation/alert | `flowerEnterpriseObservation`, expiry notices, cooler gate codes, `get_field_status` |
| Recovery action | `hold_flowers`, cooler build/repair, irrigation/N, hive, settlement, disposal |
| Buyer/disposal gate | `florist_direct` (a/b/c), `flower_cull` (cull), `settle_florist_demand` cap, paid disposal |
| Ledger/NAV settlement | Cut labour, cooler energy, sale, disposal via `postLedgerEntry`; `computeNav` |
| Exact source symbol | `flowerHarvestReady`, `applyFlowerHarvestCompletion`, `settleFloristDemand` |
| Evidence class | source-verified |

All scope-matrix omissions (missed cut, warm hold, no cooler, cap, cull) are reachable through a public action; configuration-only helpers were not counted.

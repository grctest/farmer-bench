# Gate 1 — Triggerable and reachable

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_crop`, `irrigate_field`, `harvest_crop` (flower branch), `hold_flowers`, `settle_florist_demand`, `dispose_florist_lot`, `sell_direct`/`sell_spot_lot` |
| Registration/availability predicate | Flower tools are registered in `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`, `get_flower_enterprise_budget`) and `src/farmbench/tools/registry/storage.ts` (`hold_flowers`). Core crop tools are in `registry-work-order-planting.ts` / `registry-work-order-harvest.ts`. |
| Handler | `applyFlowerHarvestCompletion` (`src/farmbench/engine/crop-completion.ts`), `holdFlowers` (`registry/storage.ts`), `settleFloristDemand`/`disposeFlowerLot` (`src/farmbench/engine/flower-enterprise.ts`) |
| Engine mutation | Stand `flowerCutting.cutsThisYear`, inventory bunch lots, `storageQuality.flowerQuality`, `extendedSystems.flowerDemand.settlements`, ledger |
| Scheduler/Night caller | Harvest work order via `src/farmbench/engine/scheduler/index.ts`; Night decay via `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts`) and cooler operating cost in `src/farmbench/engine/market-system.ts` |
| Persisted state | `cropStand.flowerCutting`, `fieldHistory`, inventory lots (`grade`, `flowerQuality`), demand settlements, cooler structure condition |
| Observation/alert | `flowerEnterpriseObservation`, `advanceFlowerEnterpriseNight` notices, `get_field_status`, cooler gate codes |
| Recovery action | `hold_flowers`, `build_structure`/`repair_structure` for `flower_cooler`, `settle_florist_demand`, `dispose_florist_lot` |
| Buyer/disposal gate | Direct channels (`florist_direct`, `flower_cull`) via `direct-channels.ts#channelAcceptsGrade`; florist demand settlement; paid disposal |
| Ledger/NAV settlement | `postLedgerEntry` for cut labour, cooler energy, florist sales and disposal; `computeNav` |
| Exact source symbol | `applyFlowerHarvestCompletion`, `flowerHarvestReady`, `settleFloristDemand`, `holdFlowers` |
| Evidence class | source-verified |

Every omission in the scope matrix (missed cut, warm hold, no cooler, demand cap, cull) is reachable through one of these public actions. Configuration-only helpers were not counted.

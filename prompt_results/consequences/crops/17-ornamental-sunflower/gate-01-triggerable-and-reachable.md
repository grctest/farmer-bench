# Gate 01 — Triggerable and reachable (ornamental sunflower)

Every omission, delay, mistimed cut, unpollinated bloom, warm hold, and bypass in the prompt is reachable through a public tool or work-order path; helpers alone are never counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Plant via crop plant tool; hive via apiary booking; irrigate/fertilize via field work tools | `src/farmbench/tools/registry` plant/field-work entries; `cut_flowers`/`sunflower_flowers` planting windows days 121–166 |
| Registration/availability | Flower ids registered in catalog and tool schemas | `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS` |
| Handler | Cut/hold/sell handled by harvest completion, storage, and market-channel tools | `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`); `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| Engine mutation | Cut windows, readiness, and cut counter enforced at completion | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`; `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` |
| Scheduler/Night caller | Night decay of held bunches via stored-quality advance | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` via `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, called from `src/farmbench/engine/agronomy.ts` |
| Persisted state | Cut counter, grade, vase life, cooler stamps persist on stand/lot | `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState`; `FL-<order>` lots with `flowerQuality` in `storageQuality` |
| Observation/alert | Cooler full/required and flower enterprise views disclose blocks | `src/farmbench/engine/observe-alerts.ts` (`COOLER_FULL_CODE`, `COOLING_REQUIRED_CODE`); `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` |
| Recovery action | Re-hold, cooler build/repair, re-cut, paid disposal reachable | `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`; `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` |
| Buyer/disposal gate | Florist demand, direct channels, and disposal gates reachable | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`; `florist_direct` / `flower_cull` channels; donation/processing/forced-sale disposal shims |
| Ledger/NAV settlement | Cut labour, cooler cost, sale revenue, disposal cost post once | `src/farmbench/engine/labor.ts#postFlowerCutLabour`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified.

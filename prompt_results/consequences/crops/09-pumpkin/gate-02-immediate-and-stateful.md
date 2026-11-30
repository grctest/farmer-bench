# Gate 2 — Immediate and stateful

The first material effect of each pumpkin omission must change persisted stand, fruit-quality, work-order, inventory, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Omitted hand-pick leaves the stand; recorded chill/warm conditions attach to the lot | `tools/registry/storage.ts#hold_produce`, `catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `hold_produce` validates the lot exists; harvest completion validates the stand and window | `engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Handler | Completion writes `harvestReport` with grade, moisture-equivalent and settlement mode; conditions write T/RH | `engine/harvest.ts#harvestToInventory`, `engine/crop-quality.ts#harvestQualityOverlay` |
| Engine mutation | `produceHoldingLoss` returns `lossPct`, `grade` (`chilled`/`rotted`) and `chilled` flag from recorded conditions | `engine/crop-quality.ts#produceHoldingLoss`, `engine/crop-quality.ts#produceHoldingProfileForCrop` |
| Scheduler/Night caller | Night applies the holding outcome and postharvest shelf-life decay to persisted lots | `engine/tick.ts#runTick`, `engine/labor-system.ts#advancePostharvestNight` |
| Persisted state | Stand `cumulativeQuality`, lot `storageQuality.storageLossPct`, graded-lot shelf-life stamps | `engine/state/field-state.ts`, `engine/postharvest.ts#GradedLotState` |
| Observation/alert | Postharvest capacity and shelf-life alerts read the persisted seam | `engine/observe-alerts.ts#postharvestAlerts` |
| Recovery action | Re-cool correction re-records conditions; sort/diversion consumes the lot state | `tools/registry/storage.ts#hold_produce` |
| Buyer/disposal gate | Sale refusal reads persisted contracts and grade, never caller claims | `engine/market-sale-paths.ts#contractSaleRefusal`, `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | First debits and receipts post to the ledger with traceable lot identity | `engine/ledger.ts#postLedgerEntry`, `engine/food-safety.ts#traceabilityComplete` |

Statefulness is source-verified: the catalog cool window prices rot and chilling at Night from recorded actuals, the graded-lot shelf-life stamps (`gradedAtYearIndex`/`gradedAtDay`/`gradedShelfLifeDays` via `processHarvestLot`) persist on the lot, and no advisory projection mutates production state.

Verdict: Fully functional. Evidence class: source-verified.

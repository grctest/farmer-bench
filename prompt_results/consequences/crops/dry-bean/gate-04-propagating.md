# Gate 4 — Propagating

**Verdict: Partially functional.**

Sclerotinia propagates from a sunflower predecessor into the dry-bean stand through the shared host group, and rejected grades propagate into buyer settlement and cash. Wet-lot propagation into shared bins via `binMixingSpoilageShare` is not reachable for dry bean, and the unharvested carry-over marker that should propagate a skipped harvest into the next season has no producer.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (sunflower then dry bean), `spray_field`, `harvest_field`, `manage_storage`, `sell_spot`/`sell_direct`/`deliver_to_coop`. |
| Registration/availability predicate | `availableToolsForState`; `store_grain` refuses `lb` grain lots. |
| Handler | `createPlantingWorkOrder`, `createSprayWorkOrder`, `createHarvestWorkOrder`, storage and sale handlers. |
| Engine mutation | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#refinedRotationQualityFactor`, `#sclerotiniaTimingGrade`; `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure`; `src/farmbench/engine/agronomy.ts#pestPressureComponents`; `src/farmbench/engine/drying.ts#coStoredMycotoxinRisk`; `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`. |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/market-system.ts#createMarketSystem`. |
| Persisted state | `field.fieldHistory`, `field.cropStand.infectionPressure`, lot `grade`, `donRiskPct`, `coStoredMateRiskIndexes`, ledger cash. |
| Observation/alert | `crop:head_rot`, `crop:spray_window:dry_bean`, `rotationPathogenPressure`/`sclerotiniaPressure` in `get_field_status`. |
| Recovery action | `spray_field` inside the flowering window; `bait` for storage pests; isolation of a co-stored lot (`CO_STORAGE_ISOLATION_COST_CENTS`). |
| Buyer/disposal gate | `settledLotPriceCents` at every outlet; `refusedSaleDisposal`. |
| Ledger/NAV settlement | `postLedgerEntry` on the sale; NAV through `computeNav`. |
| Evidence class | source-verified. |

## Spread paths

| Path | Chain | Verdict |
|---|---|---|
| Sunflower → dry bean (rotation pathogen) | Harvested sunflower writes a `fieldHistory` row (`src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear`); `#rotationPathogenPressure` maps both to the `sclerotinia` host group and returns 0–1; `#refinedRotationQualityFactor` multiplies `1 − 0.08 × pressure` into `managementQuality` daily (`src/farmbench/engine/agronomy.ts#createAgronomySystem`). | Works. |
| Sunflower → dry bean (infection) | `cropWeatherStress` computes inoculum from history rows whose `cropId === stand.cropId` only (`src/farmbench/engine/crop-zones.ts`), so a sunflower predecessor does **not** raise the stand's infection inoculum. Rotation pressure above is the only cross-host path. | Partial. |
| In-season Sclerotinia → grade → buyer | `infectionPressure` → `sclerotiniaDiseasePressure` → `sclerotiniaHarvestSettlement` disease factor/grade → lot `grade` → `settledLotPriceCents`. | Works. |
| Wet lot → shared bin | `store_grain` refuses `lb` grain; a zoned `bu` lot is ~80,000 bu against a 1,000-bu opening bin, so it cannot be stored; no two dry-bean lots can share a bin. | Not reachable. |
| Wet lot → co-stored risk | `#coStoredMycotoxinRisk` runs Night for stored lots; unreachable for the same reason. | Not reachable. |
| Rejected grade → cash | Sale refusal or sample cap flows into `sellSpotLot`; cash posts through `postLedgerEntry`. | Works. |
| Skipped harvest → next season | `UNHARVESTED_HISTORY_MARKERS`/`#unharvestedCarryoverFitnessFactor` require a history row with `yieldPerAcre === undefined`; no writer creates one. | Not reachable (F3). |

## Notes

- Zone histories merge into field history (`src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField`), so a zoned sunflower season is visible to the next dry-bean planting.
- The offline spread of Sclerotinia between farms is deliberately out of scope (`src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`).

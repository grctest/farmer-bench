# Gate 1 - Triggerable and reachable (soybean)

**Verdict: Pass with one boundary gap.** Every audited soybean omission has a
public entry point, but the catalog harvest window is not a hard gate for
soybean, so "harvest after Nov 15" is reachable only as a warning-bearing
order, and "never harvest" is reachable by omission.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (field_id, crop_id, seed, acres, optional variety/seed lot), `harvest_field` (field_id, acres, combine settings, optional frost/traffic override), `terminate_crop` (field_id), `spray_field` (product_id, rate_l_ac), `store_grain`/`sell_grain`/`dry_grain`, `get_replant_advice`, `get_field_status`. Registered in `tools/registry.ts#TOOL_REGISTRY` (`plant_field` :450, `spray_field` :455, `harvest_field` :469, `terminate_crop` :478). |
| Registration and availability predicate | Work-order variants are registered in `tools/registry-work-orders.ts` (`{ kind: 'terminate_crop' }` :328 and :2475; `spray_field` effect :1923/:2110). Harvest booking is `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; planting booking is `tools/registry-work-order-planting.ts`. Availability is state-derived: field must exist, stand must be present/mature, field trafficable (or override), crop priced. |
| Handler | `engine/crop-completion.ts#applyCropWorkOrderCompletion` dispatches `plant_crop` -> `#applyPlantCompletion` (:757), `harvest_crop` -> `#applyHarvestCompletion` (:1776), `terminate_crop` (:1721-1732). |
| Engine mutation | Planting creates `field.cropStand` via `engine/phenology.ts#createCropStand` and consumes seed inventory. Harvest clears the stand, creates a lot (`engine/harvest.ts#harvestToInventory`, `crop-completion-harvest.ts` :1295) and banks the legume credit (:617-640). `terminate_crop` deletes `cropStand` with no other mutation. |
| Scheduler/Night caller | Work orders progress in `engine/scheduler`; Night passes in `engine/market-system.ts` (wet holding :531, storage shrink/heating :600-720) and `engine/tick.ts#runTick`. |
| Persisted state | `field.cropStand` (stage, GDD, quality history, infectionPressure), `field.fieldHistory`, `field.soil` N pool, inventory lots (grade, moisture, wetHoldingHours), ledger/finance, NAV. |
| Observation/alert | `engine/observe-alerts.ts` field alerts (unharvested marker :1092-1105, bloom spray :1467-1490, pollination projection :3599-3615), `engine/observe-views.ts` harvest-moisture/shatter view (:2502-2510), `work-order-planning.ts#outsideCatalogWindowWarning` harvest warning. |
| Recovery action | Replant (`replant_field` / `get_replant_advice`), spray, drying/aeration (`manage_storage`), disposal/feed diversion, termination. |
| Buyer/disposal gate | `engine/market-sale-paths.ts#settledLotPriceCents` (:474), `engine/elevator.ts#buildSettlementTicket` (:929), `tools/registry/markets-specialty.ts` IP settlement (:1384). |
| Ledger/NAV settlement | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, harvest ledger post at `crop-completion-harvest.ts` :1546 (`postHarvestLedger`). |
| Exact source symbols | `catalog/data/crops/soybean.json`; `catalog/crops.ts#loadCropCatalog`, `#STORAGE_SENSITIVE_CROP_IDS` (:256-271); `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.soybean` (:365-374), `#calibratedPlantingCropForCrop` (:413), `#FINAL_PLANTING_DAYS` (RMA day 166), `#soybeanShatterBushelsPerAcre` (calibrated-weather.ts :558); `registry-work-order-harvest.ts` window gate :324-360. |
| Evidence class | source-verified; catalog facts committed-artifact. Runtime not re-probed. |

## Reachability notes

- Out-of-window planting is committable free will: the calibrated late tiers
  price it and `finalPlantingCoverage` voids insurance after Jan day 166
  (`timing-curves.ts#FINAL_PLANTING_DAYS`, `RMA_CROP_PROFILES.soybean` in
  `calibrated-finance.ts` :161-173) with `FINAL_PLANTING_VOID_FACTOR = 0.7`.
- The harvest date window is enforced only for `dry_bean`, `sugar_beet` or a
  year-offset crop (`registry-work-order-harvest.ts` :324-360). Soybean is a
  date-range crop with year offset 0, so it falls to the warning path at :627.
  Reachable, but not gated (see SB-H1).
- "Never harvest" is reachable because the stand simply persists and the field
  can be terminated or left standing into the next year (see SB-H2).
- Food-grade/high-oleic soybean gates are reachable through a field
  `specialtyIdentity` record consumed at harvest (:746) and at specialty sale
  (`markets-specialty.ts#specialtyIdentityGates` :675, :1156).

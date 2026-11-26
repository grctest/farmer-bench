# Stage 9 — Harvest execution and quality grading (pumpkin)

Verdict: **Partially functional**. Integer-pound lots, grade/dockage persistence, rollback on rejection and nutrient export reconciliation are live; hand-pick labour binding and a pumpkin bruise/immature grade are not. Finding IDs: PF-07, PF-04, PF-10.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Work order binds crew/hours/cash, cannot complete without labour | Fail | generic `harvest_field` work order binds machine/operator; `bookCustomCrew` flat $450/day, no crew size/hours/ac (`harvest-logistics.ts:111-180`); module advisory-only header (PF-07) | source-verified |
| Cutting/bruising damage graded | Partial | `stoneBruiseDockagePct` applies only to stone-sensitive crops (`soil-grading.ts:179-182`, pumpkin excluded PF-10); `rockIngestionOutcome` posts damage (`crop-completion.ts:1003-1019`); no hand-cut/bruise grade for pumpkin | source-verified |
| 25,000 lb/ac persisted as integer pounds | Pass | `pumpkin.json:59-62` yield_ceiling 25000 lb/ac; `harvestToInventory` (`engine/harvest.ts#harvestToInventory`) quantizes; `assertNonNegative`/safe-integer checks (`invariants.ts:892-895`) | source-verified |
| Grade and dockage stored on lot | Pass | `baseLot.grade` chain (`crop-completion.ts:1168-1181`), `valueCentsPerUnit` (`:1182-1184`), `harvestReport` (`:1185-1237`); lot exposes grade to `settledLotPriceCents` | source-verified |
| Rejected work rolls back, no minted lot | Pass | `maybeActivateCropWorkOrder` keeps `proposed` without charging seed (lat.md/tool-domains.md:29); `applyCropWorkOrderCompletion` only mints on completion; `bin_entry` validates lots (`bin-entry.ts:270-274`) | source-verified |
| No combine header/`applyCombineLoss` required for pumpkins | Pass | `effectHeaderMismatch` only when `header` supplied; `combineLoss` applied generically but `stand.yieldUnit==='lb'` path (`harvestToInventory`) does not require header cover; `headerCoversCrop` is advisory for grain | source-verified |
| Nutrient export reconciles against soil pool | Pass | `settleCropNutrientsAtHarvest` (`crop-completion.ts:873`) capped by available soil pool (`crop-nutrients.ts#settleCropNutrientsAtHarvest:290+`) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (required `field_id|fieldId`), `manage_harvest action:book_crew|assign_cart|set_straw_fate` (`tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`), `process_harvest_lot` (`crop-animal-expansion.ts`, postharvest line).
- **Registration/availability predicate.** `harvestLogisticsToolEntries` at registry.ts:121; `fieldWorkToolEntries` at `:134`; zones variants in `registry-work-order-harvest.ts`.
- **Handler.** `createHarvestWorkOrder` (`:235-304`), `bookCustomCrew` (`harvest-logistics.ts#bookCustomCrew:111-180`), `applyCropWorkOrderCompletion` (`crop-completion.ts` harvest branch).
- **Engine mutation.** `harvestToInventory` mints `L-${order.id}` lot with integer quantity, grade, moisture, value per unit (`crop-completion.ts:1152-1238`); soil nutrient export and residue settled (`:1249-1255`); `plowRequiredNext` from `PLOW_REQUIRED_AFTER_CROPS` (`:1258-1260`).
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` advances and completes harvest orders, posts fuel/wear, gates crop completion.
- **Persisted state + invariants.** `inventory` lot ids unique (`invariants.ts:806-809`), quantity/value non-negative (`:892-895`), storage quality checks (`invariants-sensing-marketing-water.ts:162-186`); `stand` reset with field history (`crop-completion.ts:1261+`).
- **Observation/alert.** `get_field_status` publishes crop stage/history; harvest result data reports `harvestReport` with quality/grade; `harvestLogisticsAlerts` for cart starvation (`harvest-logistics.ts:203-218`).
- **Ledger/NAV settlement.** Lot `valueCents` enters NAV (`scoring.ts:454`); sale posts cash/receivable through `sellSpotLot`.
- **Source symbols.** `engine/harvest.ts#harvestToInventory`; `engine/crop-completion.ts#applyCropWorkOrderCompletion:1000-1238`; `engine/harvest-logistics.ts#bookCustomCrew:111`; `engine/soil-grading.ts#STONE_SENSITIVE_CROPS:173`.
- **Evidence class.** source-verified.

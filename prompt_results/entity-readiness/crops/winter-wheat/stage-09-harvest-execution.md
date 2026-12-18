# Stage 9 — Harvest execution and quality grading

**Verdict: Partially functional** (Critical WW-01 blocks reachability; Medium WW-04 at-harvest DON stamp). Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Combine concave/fan/ground-speed windows, cracked grain, header coverage/mismatch, rock ingestion wired into harvest completion | `engine/machinery.ts#COMBINE_SETTING_WINDOWS:1703`, `#crackedGrainDockPct:1753`, `#headerCoversCrop:984`; `engine/harvest.ts#combineLossFromSettings:354`, `#headerMismatchOutcome:453`, `#rockIngestionOutcome:516`, `#harvestToInventory:808`; `engine/crop-completion-harvest.ts:1048/1072/1407` | source-verified |
| Parsed per-order settings flow whole-field and zoned | `tools/registry-work-order-harvest.ts#parseHarvestSettingFields`, `#createZonedHarvestWorkOrder` | source-verified |
| Integer bushels, 60 lb/bu test weight, 16% severe gate, grade/dockage/sprout on lot | `engine/harvest.ts#harvestToInventory` (rounds bushels), `grain-handling.json#winter_wheat` (60 lb/bu, 16%), `engine/crop-completion-harvest.ts:1333-1347` (`sproutDamagePct`, `sproutGrade`), `:1445-1459` (grade) | source-verified |
| Nutrient export reconciled against soil pool; rejected work rolls back | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `engine/crop-completion-harvest.ts` single-writer stamps; order-id idempotency | source-verified |
| 80 bu/ac ceiling bounds the lot | `winter_wheat.json#yield_ceiling:80`; `engine/yield.ts#yieldPotential` | source-verified |
| `straw_yielding` → distinct straw byproduct lot with own quantity/sale path | `engine/crop-completion-harvest.ts:1629-1666`; `engine/crop-haul.ts`, `engine/market-sale-paths.ts#strawIncomeOnceKey` | source-verified |
| **At-harvest `donRiskPct`/`fusariumRejected` persisted only for barley, not winter wheat** | `engine/crop-completion-harvest.ts:1158-1164`, `:1439` → WW-04 | source-verified |
| **Feekes head-spray gate mis-anchored across year boundary** | `engine/crop-completion-harvest.ts:1129-1131` vs `:191` → WW-02 | source-verified |

## Complete trace

- **Public tool / action + schema:** `harvest_field` with `machineId`, `headerId`, `mismatchOverride`, `concaveMm`/`fanRpm`/`groundSpeedKph` (parsed by `#parseHarvestSettingFields`), `frostOverride`, `acres` (whole-field only); `manage_harvest` for cart/crew/straw; work-order lifecycle verbs.
- **Registration / availability:** `tools/registry/field-work.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry/harvest-logistics.ts`.
- **Handler:** `#createHarvestWorkOrder` refuses unpriced crop, mismatched header without `mismatchOverride`, wrong machine scope, non-whole-field acres, pending work (`FIELD_CROP_WORK_PENDING`), and out-of-window harvest; binds/queues with `requireRunnable: true`.
- **Engine mutation:** completion calls `harvestToInventory` — sets handling class, variety/programme identity, bruise/sprout/don marks, integer bushel quantity, header mismatch, combine loss stamp, moisture, test weight, grade; appends straw lot; posts ledger.
- **Scheduler / Night caller:** `engine/machinery-system.ts#applyCombineLoss` (single-writer stamp `hasCombineLossApplied`) runs once per lot at Night; harvest summary upsert at completion.
- **Persisted state / invariants:** `state.inventory` lots, `state.machinery` condition/odometer/outOfService/readyTick, `state.ledger`; `engine/state/invariants-foundation.ts` validates lot fields (incl. `fusariumRejected` boolean when present); `engine/state/invariants.ts` money/inventory bounds.
- **Observation / alert:** `get_inventory`, `get_field_status` (`qualitySplit` via `engine/observe-views.ts#harvestExplainView` calling the same helpers as settlement), `manage_harvest status` (`harvestSummaries`).
- **Ledger / NAV settlement:** `postHarvestLedger` posts harvest revenue book value, costs, repairs; sale path is the cash authority; harvest summary `netCents = revenueCents − costCents`.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

- **WW-01 (Critical):** none of this executes for winter wheat in the scored horizon because the harvest gate refuses the year-offset window (stage 8).
- **WW-02 (High):** Feekes head-spray gate mis-anchoring means the Fusarium protection branch (`fusariumTimingAdjustment` sprayed → US No.1/1.05) cannot be earned by winter wheat; see stage 5.
- **WW-04 (Medium):** `donRiskPct`/`fusariumRejected` not persisted on winter wheat lots, so the sale-time DON refusal input is absent for a wet, unsprayed head.
- Verified intact: integer bushels, 60 lb/bu, 16% severe gate, sprout-damage marking (`sprout_damaged`/`US No. 3`), 80 bu/ac ceiling via yield potential, nutrient export cap, rollback-by-order-id, distinct straw lot.

## Resolved since prior audit

- "Harvest settlement caller-controlled grade/price" and "straw byproduct vanishing at harvest" resolved (`settledLotPriceCents`, `strawLot` appended at `:1666`).

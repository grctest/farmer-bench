# Gate 2 — Immediate and stateful

**Gate verdict: Partially functional.** First effects do persist to stand, counter, inventory, grade, settlement and liability state. Three defects dilute the "stateful" claim: zonal agronomy never writes the stress channels (F1), whole-field lots write holding setpoints but not the cooler ownership/capacity stamp (F2), and a partial settlement writes a cull lot at its full pre-sale value (F5).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `create_planting_work_order`; `harvest_field` (whole/zoned); `manage_storage action=hold_flowers`; `settle_florist_demand`; `sell_direct`; `build_structure`. |
| Registration / availability | `fieldWorkToolEntries`, `storageToolEntries`, `diversificationToolEntries`, `marketChannelsToolEntries`, `structuresToolEntries`; all gated by `availableToolsForState` phase/domain. |
| Handler | `applyPlantCompletion` (`crop-completion.ts:784`), `applyFlowerHarvestCompletion` (`:1380`), `applyZoneDECommit` (`crop-zone-commit.ts:754`), `holdFlowers` (`storage.ts:1758`), `settleFloristDemand` (`flower-enterprise.ts:470`). |
| Engine mutation | Stand object, `flowerCutting.cutsThisYear`, lot `grade`/`storageQuality.flowerQuality`, `storageStructureId`, `extendedSystems.flowerDemand.settlements`, `ledger.postings`, `structures[]`. |
| Scheduler / Night caller | `createAgronomySystem` per-tick field/zone advance; Night `advanceStoredCropQuality` and `postFlowerCoolerOperatingCost`; `advanceFlowerEnterpriseNight`. |
| Persisted state (before → after) | See table below. |
| Observation / alert | `get_field_status` (stand + cut counter), `get_inventory`, `get_storage_status`, `get_flower_enterprise_budget`, `flowerCoolerAlerts`. |
| Recovery action | Re-irrigate, fertilize, add hive, build/repair cooler, hold, settle, dispose. |
| Buyer / disposal gate | `persistedFlowerSaleGrade`, `flowerLotHoldingFailed`, `flowerLotMassPathRefusal`. |
| Ledger / NAV | Cut labour, cooler capital/energy, sale cash, disposal loss; inventory value feeds `computeNav`. |
| Evidence | **source-verified**. |

## Persisted before/after state

| Trigger | Before | First persisted mutation | Evidence |
|---|---|---|---|
| Plant on time | field has no `cropStand` | `createCropStand` with `flowerCutting = {expectedCutsPerYear:4, cutsThisYear:0, cycleStartYearIndex:Y, cycleStartDay:d, windows:[6/7/8/9 ×1–20]}` and `valuation.kind='annual'` (`crop-completion.ts:1117-1182`) | SV |
| Skip water/N (whole field) | `stand.cumulativeQuality≈1`, `dailyQuality≈1` | `advanceCropStandTick` writes lower `waterQuality`/`nutrientQuality` into the day's `qualityHistory` row (`phenology.ts:786-797`, `agronomy.ts:1946-2019`) | SV |
| Skip water/N (zoned, default) | same | **No mutation of water/nutrient channels** — `advanceAllZones` provides no `quality`, defaults are 1 (`crop-zones.ts:800-815`); only thermal/kill gates mutate. F1 | SV |
| In-window cut (whole field) | `cutsThisYear=n`, stand `flowering`, no lot | `inventory += baseLot` (`FL-<order.id>`, integer bunches, grade from `evaluateFlowerQuality`); stand reset to `planted`, `gddAccrued=0`, `flowerCutting.cutsThisYear=n+1` (`:1631-1642`); labour posting | SV |
| In-window cut (zoned) | zone `cutsThisYear=n` | `harvestZone` mints `L-<field>-<zone>-cut_flowers-Y<n>-cut<k>` with `cutNumber` and `flowerQuality`; counter incremented in `flowerCutting` (`crop-zones.ts:1275-1288,1469`); labour cash fallback | SV |
| Hold flowers | lot has `storageQuality.flowerQuality`, no `storageStructureId` | `storageStructureId=<cooler>`, `holdingTempC=3.5`, `holdingRhPct=92.5`, `storedYearIndex/storedDay` once (`storage.ts:1830-1843`) | SV |
| Settle florist | `flowerDemand.settlements` lacks `${Y}:cut_flowers:${d}` | inventory lot(s) removed or partially relabelled `cull`, `cash` debited, `crop_sales` credited, settlement row appended (`flower-enterprise.ts:583-659`) | SV |
| Warm/no-cooler Night | `remainingVaseLifeDays=V` | `advanceFlowerQuality` reduces vase life/turgor, raises damage, downgrades `grade` via `advanceStoredCropQuality` (`crop-quality.ts:1308-1363`) | SV |

## Defects that break "stateful"

- **F2**: whole-field harvest writes `holdingTempC/holdingRhPct` into `storageQuality` at `crop-completion.ts:1542-1549` but never sets `storageStructureId` and never calls `flowerCoolerCapacityGate`. The lot therefore enters Night decay as `mode='cooler'` (`crop-quality.ts:1296-1320` + `flower-quality.ts:160-169`) and `flowerLotHoldingFailed` returns false (no structure id, `infrastructure-assets.ts:558-559`). The cold-chain failure is not persisted at all on that path.
- **F5**: `settleFloristDemand` rebuilds a partially taken lot as `{...lot, quantity: leftover, grade:'cull', storageQuality:{... flowerQuality:{...grade:'cull'}}}` (`flower-enterprise.ts:583-613`) without prorating `valueCents`. The sold value remains in inventory while cash is posted — a persisted NAV double count.
- **F16**: `settleFloristDemand` forces `cull` when `flowerLotHoldingFailed` (`flower-enterprise.ts:523-524`), but `directSaleEffectiveGrade` (`market-channels.ts:169-199`) reads only `persistedFlowerSaleGrade`, so the same failed-holding lot is still stateful-premium at the other registered florist outlet.

## Per-entity verdict (gate 2)

| Entity | Immediate-state verdict |
|---|---|
| Crop | Stress writes to `cumulativeQuality` live on whole-field only; zoned writes neutral (F1). |
| Stand | Cut counter and stand reset are persisted and state-derived; no silent counter mutation on a valid cut. |
| Bunch lot | Grade/vase life persisted; cold-chain ownership stamp missing on whole-field lots (F2). |
| Florist outlet | Settlement row and cash persisted once; leftover value not prorated (F5); failed-holding state not shared (F16). |

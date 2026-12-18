# Gate 2 — Immediate and stateful

**Verdict: Functional with one material seam (F2, High).** The first material effect of each
reachable omission is persisted in stand, cut-counter, pollination, soil/water, inventory, grade,
demand or liability state. The zoned cut is the exception: it persists a lot and cut counter but
skips the cooling gate and setpoints, so the first persisted state is incomplete.

Evidence class **source-verified** throughout.

## Immediate persisted mutations by trigger

| Trigger | First persisted mutation | Exact symbol | Before → after | Evidence |
|---|---|---|---|---|
| On-time plant | `field.cropStand.flowerCutting` created with `cutsThisYear:0`, `cycleStartYearIndex`, 3 windows; stand GDD 0 | `crop-completion.ts:1158` `createFlowerCuttingState`; `phenology.ts#createCropStand` | no stand → stand with cut plan | source-verified |
| Whole-field in-window cut | `FL-<order>` inventory lot (`unit:'bunch'`, `handlingClass:'ornamental'`, grade, `flowerQuality`), `cutsThisYear + 1`, labour posting/liability | `crop-completion.ts#applyFlowerHarvestCompletion:1591-1643, 1684-1734` | inventory +1 lot, counter 0→1, ledger +1 wage posting | source-verified |
| Fourth / out-of-window cut | **No state change**; whole-field throws at completion, booking returns `CROP_NOT_MATURE` | `crop-completion.ts:1402-1412`, `registry-work-order-harvest.ts:283-297` | state identical | source-verified |
| No serviceable cooler (whole-field) | order `status:'queued'`, `pausedReason: COOLING_REQUIRED`, `pausedDay/YearIndex`, notice; **stand and cut counter unchanged** | `crop-completion.ts:1459-1492` | no lot, no counter increment | source-verified |
| No serviceable cooler (zoned) | **lot minted anyway**, counter incremented, no `COOLING_REQUIRED` notice | `crop-zone-commit.ts#applyZoneDECommit:1006-1266` (no `flowerCoolingGate` anywhere in file); `crop-zones.ts#harvestZone:1339-1349` | F2: state diverges from whole-field | source-verified |
| Missing crew / PPE | notice with `cutLabour.code`; no lot, no counter, no cash labour fallback (unless owner-crew fallback) | `crop-completion.ts:1497-1541` | state unchanged except notice | source-verified |
| Unpaid hive at bloom | lower `stand.cumulativeQuality` via `pollinationFactor`; no dedicated pollination state flag | `agronomy.ts:1401-1412, 2054`, `bees.ts#pollinationFactor` | quality factor 1.075 (full) → 0.925 (none) on 1 ac | source-verified |
| Water/N stress at flowering | `soil.waterMm`/`nitrogenKgHa` debited, `stand.cumulativeQuality` and `etDeficitFactor` updated | `agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `crop-nutrients.ts:264-272` | soil pools reduced, quality lower | source-verified |
| Warm/dry night hold | `storageQuality.flowerQuality` decayed, `grade` downgraded, `quantity` and `valueCents` scaled by `keep` | `crop-quality.ts#advanceStoredCropQuality:1275-1363` | vase life −(decay·days), grade index climbs | source-verified |
| Over-capacity `hold_flowers` | no mutation; `COOLER_FULL` returned | `storage.ts#holdFlowers:1800-1806` | state identical | source-verified |
| First florist settlement | inventory lots consumed, `flowerDemand.settlements` row keyed `${year}:${cropId}:${day}`, cash/crop_sales posting | `flower-enterprise.ts#settleFloristDemand:511-670` | lot qty −sold, +1 settlement, +1 posting | source-verified |
| Duplicate settlement same day | no mutation; `ALREADY_SETTLED` | `flower-enterprise.ts:496-500` | state identical | source-verified |
| Cull / failed-holding lot at florist outlet | no mutation; `QUALITY_REFUSED` with `enablingTool: sell_direct` | `flower-enterprise.ts:523-537` | state identical | source-verified |
| Forced-sale cull disposal | lot consumed, `losses` debit + `cash` credit 25¢/bunch | `flower-enterprise.ts#disposeFlowerLot:680-745` | lot removed, cash −cost | source-verified |

## Gate tuple (one material effect)

- **Public tool/action + schema:** `create_harvest_work_order {fieldId, cropId}`; `manage_storage {action:'hold_flowers', lotId}`; `settle_florist_demand {cropId, quantity}`.
- **Registration/availability:** M/A/E for work orders and settlement; `manage_storage` in storage domain; cooler required at whole-field completion.
- **Handler:** `createHarvestWorkOrder` / `holdFlowers` / `settleFloristDemand`.
- **Engine mutation:** as tabulated; every mutation is a replacement `FarmState` committed by the dispatcher after validation.
- **Scheduler/Night caller:** `runScheduler`; Night `advanceStoredCropQuality`, `postFlowerCoolerOperatingCost`, `advanceFlowerEnterpriseNight`.
- **Persisted state:** inventory, `field.cropStand.flowerCutting`, `extendedSystems.flowerDemand.settlements`, ledger.
- **Observation/alert:** notices for cooling/crew; `get_field_status`, `get_flower_enterprise_budget`, `FLOWER_SETTLEMENT`/`FLOWER_EXPIRED` notices.
- **Recovery action:** build/repair cooler, hire crew, re-cool via `manage_storage action=hold_flowers`.
- **Buyer/disposal gate:** persisted grade at every outlet; cull refused/disposed.
- **Ledger/NAV settlement:** once-only labour/sale/disposal postings; `lot.valueCents` in NAV (see F7 for the stale cull remainder).
- **Exact symbol:** `crop-completion.ts#applyFlowerHarvestCompletion`, `crop-zone-commit.ts#applyZoneDECommit`, `storage.ts#holdFlowers`, `flower-enterprise.ts#settleFloristDemand`.
- **Evidence:** source-verified.

**Conclusion:** Immediate statefulness holds for whole-field, storage and settlement paths;
the zoned harvest is the one incomplete first-effect seam (F2).

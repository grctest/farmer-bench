# Harvest

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical. Horizon:
365 days. Runtime probe: not performed.

## Scope

`harvest_field`; trace `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, harvest
damage/rock ingestion, tare shrink, root units (`cwt` or `t`), grade, and `storageQuality` onto the lot.

## Evidence matrix

| Stage check | Public tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Book harvest | `harvest_field` / `harvest_field` | Declared schema: zone scope (`zoneId`/`zones`), `headerId`/`header`, `mismatchOverride`, `frostOverride`, `forecastMinC`, combine settings (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`), `trafficOverride` | `fieldWorkToolEntries` order 17, domain `field_work`, phase `*`; `workWindowBlock` then `createHarvestWorkOrder` | Validates stand exists/not failed/mature, prevented planting, trafficability, catalog price/unit, harvest window, pending orders, zone/acre consistency, header compatibility, root-crop implement scope, frost gate | Creates `workOrders` entry (or `QUEUED` when non-runnable via `maybeActivateCropWorkOrder`) | Scheduler `index.ts` progresses and completes; `applyCropWorkOrderCompletion` | `state.workOrders`; no stand mutation until completion | Refusals are structured (`CROP_NOT_MATURE`, `IMPLEMENT_INCOMPATIBLE`, `PRECONDITION_FAILED` + `work_window_closed`, `FROST_RISK` etc.); `get_work_orders` shows queue | Fuel/wear/labour at completion | `tools/registry/field-work.ts#harvest_field`; `registry-work-order-harvest.ts#createHarvestWorkOrder`, `#createZonedHarvestWorkOrder` | source-verified |
| Root implement binding | `harvest_field` → machine capability | `machineId`/`machine_id`, `headerId` | `machine-capability.ts` root-crop rule (`machine-capability.ts:1040-1066`) | Requires an owned scoped lifter (or explicitly bound header) covering `potato`/`sugar_beet`; otherwise `IMPLEMENT_INCOMPATIBLE` (`enablingTool: buy_machine`) | None | Scheduler/dispatcher activation gate | `state.machinery.machines` | Refusal names `buy_machine`; `starter_fleet` has no root lifter | None | `engine/scheduler/machine-capability.ts#checkMachineCapability` | source-verified |
| Lot quantity & units | `harvest_field` completion | — | `harvestToInventory` | `harvestedQuantity = round(harvestedYieldPerAcre × acres × quality.quantityFactor × (1 − stoneDockage) × combineQuantityFactor × exposureQuantityFactor) − dryBeanShatterLb`; `unit = stand.yieldUnit` (`cwt` potato, `t` sugar beet) | `harvestToInventory` validates safe integer and value ceiling | `crop-completion-harvest.ts` | `InventoryLotState.quantity` (safe integer), `unit`, `valueCents` | `get_inventory`; NAV values `lot.valueCents` | `inventory` value carried in NAV; no revenue | `engine/harvest.ts#harvestToInventory`; `engine/crop-quality.ts#harvestQualityOverlay` | source-verified |
| Potato cure/storability attachment | `harvest_field` completion | — | `harvestQualityOverlay` (`cropId === 'potato'`) | `potatoCureOutcome` from `soilTempC`, `daysDelayed`, `blightPressure`, `cumulativeQuality`, `daysBeforeMaturity`, excess-N factor → `grade`, `curingDays`, `storability`, `storageLossPctPer30Days` (not persisted as loss) | `baseLot.storageQuality = { ...stored, curingDays, storability, storageLossPct: 0 }` | Night `advanceStoredCropQuality` consumes it | `storageQuality.storability` 0..1, `curingDays` non-negative integer, `storedYearIndex/Day`; `assertStorageQuality` invariant | `get_inventory` exposes storability/curingDays/storageLossPct; `get_field_status.cureForecast` before harvest | Harvest `valueCentsPerUnit` includes `valueFactor = clamp(0.75 + storability×0.25, 0.8, 1)` | `engine/crop-quality.ts#potatoCureOutcome`, `#harvestQualityOverlay` | source-verified |
| Potato blight quality | `harvest_field` completion | — | `potatoBlightQuality` pressure from agronomy Night, plus `potatoBlightTimingAdjustment` | `potatoBlightQuality = clamp(1 − 0.6×pressure, 0.4, 1)` already folds into stand `cumulativeQuality`; `diseaseGrade` (`sample`/`US No. 2`) from `potatoBlightTimingAdjustment` merges through `worstGrade` | Lot `grade` and `valueCentsPerUnit` | `engine/agronomy.ts` Night + `crop-completion-harvest.ts` | `field.cropQuality.blightPressure`; lot grade; `harvestReport.diseasePressure` | `get_field_status.cureForecast`, `get_inventory.grade` | Grade haircut (US No. 2 2%, sample 15%) | `engine/crop-quality.ts#potatoBlightQuality`; `engine/crop-quality.ts#potatoBlightTimingAdjustment` | source-verified |
| Sugar-beet quality & tare | `harvest_field` completion | — | `harvestQualityOverlay` (`cropId === 'sugar_beet'`) | `sugarBeetQuality` → sugar %, tare %, grade, valueFactor (0.75..1.2); `sugarBeetStorability` → storability, curingDays, storageLossPct 0 | `quantityFactor = 1 − tarePct/100`; `valueFactor`; `baseLot.grade`; `storageQuality = { sugarContentPct/100, tarePct/100, storability, curingDays, storageLossPct: 0 }` | Night `advanceStoredCropQuality` | `storageQuality.sugarContentPct`/`tarePct` 0..1; invariant | `get_inventory`; `get_market_prices` | **Tare shrink reduces quantity at harvest; high-sugar valueFactor later capped (F24-05)** | `engine/crop-quality.ts#sugarBeetQuality`, `#sugarBeetStorability`, `#harvestQualityOverlay` | source-verified |
| Rock ingestion / bruise / lifter breakage | `harvest_field` completion | `headerId`, combine settings | `rockIngestionOutcome`, `stoneBruiseDockagePct`, `lifterBreakagePct` | `rockIngestionOutcome` causes machine downtime and (seeded) repair cost + condition loss; `stoneDockage` reduces quantity; `bruisePct` floors potato loss and caps grade; sugar beet without a lifter (`lifterScoped` false) takes `6%` `lifterBreakagePct` | `machinery` downtime/condition, lot quantity/grade, `bruisePct` | `postHarvestLedger` posts repairs; Night `advanceStoredCropQuality` uses `bruisePct` floor | `lot.bruisePct` (0..100), `harvestReport.rockIngestionDowntimeDays` | `get_inventory.bruisePct`; `harvestReport` | `repairs`/`cash` for stone damage; NAV machinery condition drop | `engine/crop-completion-harvest.ts#rockIngestionOutcome`; `engine/harvest.ts#harvestToInventory` | source-verified |
| Failure-before-mutation | `harvest_field` | — | `createHarvestWorkOrder` / `createZonedHarvestWorkOrder` | Returns refusal state = input state; dispatcher proves `stateHashBefore === stateHash` | None | — | No change | Structured refusal data | None | `runner/dispatcher.ts#invokeToolInternal` | source-verified |

## Trace

1. **Booking.** `harvest_field` calls `workWindowBlock` (returns `PRECONDITION_FAILED` with
   `work_window_closed`, `day`, `restartDelayHours`, `enablingTool`), then
   `createHarvestWorkOrder`. For the standard zoned field it routes to
   `createZonedHarvestWorkOrder`, books only eligible zones, and enforces the dated harvest window per
   selected zone.
2. **Maturity.** `stand.stage === 'mature'` is required (flowers use their own cut gate). A failed
   stand returns `CROP_FAILED`; a non-mature stand returns `CROP_NOT_MATURE`.
3. **Implement.** Root crops (`potato`, `sugar_beet`) require a bound scoped lifter or explicit header;
   a general combine on a root crop is refused `IMPLEMENT_INCOMPATIBLE` with `enablingTool: buy_machine`.
   The supply-chain path is `buy_machine`/`lease_machine` (T2/T3 qualification required) and, for
   sugar beet, the `beet_defoliator_lifter` keeps `lifterBreakagePct = 0`.
4. **Overlay.** On completion `crop-completion-harvest.ts` computes `daysDelayed`,
   `harvestMoisturePct`, `blightPressure` (max of field pressure and solanaceous successor pressure),
   `diseaseGrade`, `bruisePct`, `lifterBreakagePct`, `harvestedYieldPerAcre`, and then calls
   `harvestQualityOverlay`. The returned `quality.quality` object is placed on the lot by
   `harvestToInventory` and the wet-holding clock applier only for grain lots.
5. **Quantity.** For potato the lot unit is `cwt`; for sugar beet it is `t`. `quantityFactor` is 1 for
   potato and `1 − tarePct/100` for sugar beet. The final quantity is rounded and checked to be a
   safe integer; `valueCents` is similarly checked.
6. **Value.** `valueCentsPerUnit = clamp(round(base_price × settledValueFactor) − dockageCentsPerUnit)`.
   `settledValueFactor` includes the crop-quality `valueFactor`, soil grading, contract fallback,
   disease, harvest frost, sprout, over-N, pollination, pest and worker-skill factors.
7. **Persistence & invariants.** `assertStorageQuality` validates `storability`, `storageLossPct`,
   sugar/tare fractions and stored date. Note that the root branches **do not** stamp
   `storageQuality.handlingClass = 'root'` (F24-09).
8. **Observation.** `get_inventory` projects `storability`, `curingDays`, `storageLossPct`,
   `holdingTempC`, `holdingRhPct`, `ventilationOn` for root lots; `get_field_status` provides the
   pre-harvest `cureForecast` for potato.

## Stage verdict

**Exposed / reachable / executed / effective (source-verified), with value-path defects.**
Harvest produces graded, unit-correct root lots with cure/storability state and correct tare/potato
quality attachment. The downstream sale value still loses money via F24-02 (double storage-loss
settlement) and F24-05 (sugar-beet premium), and F24-09 leaves `handlingClass` unset. Runtime not
re-probed.

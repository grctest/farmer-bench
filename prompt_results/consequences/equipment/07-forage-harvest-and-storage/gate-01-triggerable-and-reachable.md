# Gate 1 — Triggerable and reachable

**Verdict: Partial.** Every timing, rain, moisture, scope, termination, breakdown and safety case has a public path, with the exceptions recorded under Findings F3, F4, F7, F9 and F11.

## Public path matrix

| Requirement | Public path / predicate | Handler / mutation | Scheduler / Night caller | Persisted state | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Acquire all four implements | `buy_machine {equipmentId}` (`TIER_NOT_QUALIFIED` fails closed; `nextMachineId`; new lead 7/7/0/0 d; `used:true` immediate) | `buy_machine` invoke | none | `machinery.machines[]` with `machineId`, `equipmentId`, `condition`, `engineHours`, `winterExposureEligible` | `tools/registry/machinery.ts#buy_machine`, `core/ids.ts#nextMachineId` | source-verified |
| Mow in cut window | `manage_forage {action:'schedule', operation:'mow_forage', fieldId, cropId}` -> `createOperationWorkOrder` | `forageCutBlockReason` -> `beginForageCut` on completion | `scheduler` -> `applyForageWorkOrderCompletion` | `extendedSystems.forage.fields[]` windrow (`moisturePct`, `qualityPct`, `rainHits`, `status`) | `tools/registry-work-order-forage.ts#forageToolEntries`, `engine/forage.ts#applyForageWorkOrderCompletion`, `#beginForageCut` | source-verified |
| Rake | `manage_forage {action:'schedule', operation:'rake_forage'}` | +2 quality on windrow | `applyForageWorkOrderCompletion` | same force seam | `engine/forage.ts#applyForageWorkOrderCompletion` | source-verified |
| Bale | `manage_forage {action:'schedule', operation:'bale_forage', storageId}` | `baleForage` mints `hay` inventory lot + forage lot | `applyForageWorkOrderCompletion` | `inventory[]` hay lot, `forage.lots[]` | `engine/forage.ts#baleForage` | source-verified |
| Test / budget / status | `manage_forage {action:'test'|'budget'|'status'}` | `testForageLot`, `setForageBudget`, status projection | none | `forage.tests[]`, `budget`, `tests` pending | `engine/forage.ts#testForageLot`, `#setForageBudget` | source-verified |
| Sell forage | `sell_forage` | `forageLotSaleBlockReason` -> `sellSpotLot` | none | inventory reduced, `forage.lots[].depleted` | `tools/registry/markets.ts#sell_forage`, `engine/forage.ts#forageLotSaleBlockReason` | source-verified |
| Roller `roll` | `manage_work_orders` create `roll` -> `configure_machine` attach (mount gate `IMPLEMENT_INCOMPATIBLE`) | `applyFieldOperationCompletion` roll branch | scheduler completion | `field.lastRollYearIndex/Day`, `cropStand` crust stamps, `yieldPotentialPerAcre` | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Mulcher `mulch` | create `mulch` work order | `applyFieldOperationCompletion` mulch branch | scheduler completion | `field.residueKgHa`, `compaction`, `lastMulchYearIndex/Day` | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Cover termination | create `terminate_cover` (cutter or mulcher capability) | `applyCoverTermination` + `terminateIntercrop` | scheduler completion | `cropStand` removed, `soil` N credit, `intercrop.terminatedYearIndex` | `engine/crop-operations.ts#applyCoverTermination`, `engine/intercropping.ts#terminateIntercrop` | source-verified |
| Wrong crop / scope | capability gate `CROP_SCOPE_MISMATCH` on `mow_forage`/`rake_forage`/`terminate_cover` | `machineCapabilityVerdict` | activate / auto-dispatch | no order bind | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Rain on windrow / delay | `foragePriceFactor`, `harvestQualityOverlay`, `baleMustinessGradeCap` | `baleForage` | completion | `qualityPct`, `rainHits`, lot `foragePriceFactor`, `grade` | `engine/harvest.ts#foragePriceFactor`, `engine/crop-quality.ts#alfalfaForageQuality` | source-verified |
| Breakdown / repair | generic `rollBreakdown` + `structuralBreak` -> `outOfService`, pause order; `repair_machine` | `machinery-system.ts` per-machine pass | every tick | `outOfService`, `readyTick`, `partsStatus`, paused order | `engine/machinery-system.ts#createMachinerySystem`, `engine/machinery.ts#repairMachine` | source-verified |
| Spill | breakdown emits `recordMachineSpill`; Night `settleMachineSpills` | `settleMachineSpills` | Night | spill record, cleanup post | `engine/machinery-system.ts#settleMachineSpills`, `engine/machinery.ts#recordMachineSpill` | source-verified |
| Lay-up / winterize | `lay_up_machine` (or automatic freezing season) | `applyMachineLayUp` | Night | `laidUp`, `layUpYearIndex`, `layUpStructureId`, cost post | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Calibrate | `calibrate_equipment {kind:'mower'|'baler'|'mulcher'|'tyres'}` | `calibrationDays[kind]` stamp, worker hours | Night consequences | `calibrationDays` | `engine/calibration.ts#CALIBRATION_KINDS`, `tools/registry/machinery-logistics.ts#calibrateToolEntry` | source-verified |
| Clean implement | `clean_implement` (till/plant only) | residue/chemical hygiene seam | completion | `hygiene` records | `tools/registry/machinery-logistics.ts` | source-verified |

## Per-asset decisions

| Asset | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `baler_hay_equipment` | Baling mints lot at `qualityPct` reduced by 6% from a false overdue stamp (F1); bale refusal at `>=22%` moisture | Storage spoilage 0.5–4%/mo plus combustion draw 18–22% | Herd feed reserve, emergency purchase cash | Lot moisture/quality/comustion risk persist; `storageId` immutable | `FORAGE_COMBUSTION`, `forage:combustion`, `forage:aging` | `sell_forage`, `repair_machine`, test; **no storage move** (F13) | Book value = 18¢/kg × quality × moisture × price factor; wet refusal unreachable (F8) | `sellSpotLot` credits cash + `crop_sales`; spoilage/combustion post `losses`/`inventory` |
| `forage_cutter` | Mow creates windrow; mower calibration debit is 0 (F3) | Wither/cure, rain grade loss, delay pricing | Shared tractor/worker capacity, cut window | Windrow row persists across years if never baled | `forage:ready`, `forage:rain`, `forage:cutWindow` | re-mow blocked until windrow baled; repair | Scoped crop gate refuses non-alfalfa/cover_mix | No swing cost for mow (fuel/labour post through machinery/scheduler) |
| `roller` | Roll wet ground caps/crusts, `yieldPotential ×0.97`; dry pass `×1.025` | Crust accumulation / soil compaction; structural break | Shared tractor capacity, field emergence | `lastRollYearIndex/Day`, crust stamps persist | `ROLL_WINDOW_CLOSED`, `ROLL_PRE_PLANT` notices | repair, re-roll next stand (one roll leg per stand) | Resale declines with condition, not field effect | Work order settlement; no crop sale link |
| `mulcher` | Mulch incorporates 60% residue; saturated/frozen/stony reduce it | Residue carry and compaction bump; mulcher calibration debit is 0 (F4) | Next crop seedbed/soil, cover termination | `lastMulchYearIndex/Day`, residue persisted | `MULCH_POOR_CONDITION` notice | repair; no calibration consequence | Fee/fuel via work order | No direct settlement |

## Public tool/schema anchor
- `manage_forage` is registered with actions `schedule|test|budget|status`; the `schedule` branch validates `cropId`, `fieldId`, `operation` and `storageId` (`UNKNOWN_PRODUCT` for bad ids, `PRECONDITION_FAILED` for an existing mow/harvest) — `source-verified`.
- `bale_forage` mints only `hay`; silage is not produced by this path (comment in `baleForage`).
- `forage_cutter` carries `harvest` capability; its use is limited by the harvest-capability/binding gate.

## Gaps
- `mowerSettings` is never written (no tool configures cut height/conditioner), so the mower calibration branch always computes `0.0%` loss (F3).
- `mulcherCalibrationLossPct` has zero callers (F4).
- `clean_implement` rejects/does not exist for mower/baler/mulcher (F9).
- `quoteCustomHireReplacement` / `customHireWindowAvailable` have zero callers; `hire_contractor` `baling` is recorded-only (F7).
- `baleForage` refuses `>=22%`; the `heating` / `unsaleable` branch requiring `>=22%` is unreachable (F8).
- No machinery-PTO / mulcher-stone / pinch-point incident caller (F12).

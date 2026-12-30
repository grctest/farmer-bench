# Gate 2 — Immediate and stateful

Evidence class: `source-verified`.

Every trigger below writes persisted state on the same tick or call (no cosmetic notice-only effects):

## Potato / root

| Trigger | First persisted mutation | Source symbol |
|---|---|---|
| Wrong-crop or out-of-scope bind | no order created; refusal returned as result data (no state change). An acknowledged `mismatchOverride` sets `effectData.headerMismatch` on a created order | `createHarvestWorkOrder`, `machineCapabilityVerdict` |
| Early lift | `applyHarvestCompletion` prepares a lot with `grade` capped (US No. 2 ≥10 d early, sample ≥20 d) and `storageQuality.curingDays/storability` | `potatoCureOutcome` in `harvestQualityOverlay` |
| Stone strike | `postHarvestLedger` checks `stoneDamageProbability`; on hit posts `repairs`/`cash` 8,500 × load and lowers machine `condition` (1–6 pts) through `withRecomputedResale`; lot quantity × (1 − `stoneDockage`) | `crop-completion-harvest.ts` 575–620 |
| Blight | `diseaseGrade`/`diseaseFactor` from `potatoBlightProtectantWindow` + `potatoBlightTimingAdjustment` merged into lot `grade` and `valueCentsPerUnit` | `crop-completion-harvest.ts` 1234–1255, 1531 |
| Field curing | lot `storageQuality` gets `curingDays`, `storability`, `storageLossPct=0` | `crop-quality.ts#harvestQualityOverlay` |
| Storage | `store_root_crop` sets `storageStructureId`, `storageQuality.storedYearIndex/storedDay/ventilationOn/clampCondition/clampHoldDays`, and posts build cost if a cellar is auto-created (`fundRootStore`) | `storage.ts:3056`, `storage-logistics.ts:380` |
| Frost event | `applyRootFrostExposure` shrinks `quantity`, `valueCents`, writes `storageLossPct`, regrades, and appends `ROOT_FROST_EXPOSURE` notice | `crop-quality.ts:505` |
| Breakdown | machine gets `outOfService=true`, `readyTick`, `repairTimeDays`, `workshopJobId`; the order becomes `paused_operator` (`machine breakdown`); `serviceable` capacity loses the slot | `machinery-system.ts` 500–618; `capacity.ts` 380–425 |

## Sugar beet

| Trigger | First persisted mutation | Source symbol |
|---|---|---|
| Harvest | lot `quantity` × `(1 − tarePct/100)`, `grade` from `sugarBeetGradeForMeasuredQuality`, `storageQuality.sugarContentPct/tarePct/storability` | `crop-quality.ts:301,345` in `harvestQualityOverlay` |
| Defoliation/lift delay | `daysDelayed` lowers sugar (0.05/d after 14 d) and raises tare (0.15/d after 10 d) at settlement | `sugarBeetQuality` |
| Lift without lifter | `lifterBreakagePct = 6` reduces quantity | `crop-completion-harvest.ts` 1349–1355 |
| Storage | `store_root_crop` stamps `storageStructureId`, clamp state; Night `advanceStoredCropQuality` rewrites sucrose/tare/grade and shrink | `storage.ts:3056`, `crop-quality.ts` 1590–1700 |

## Flower

| Trigger | First persisted mutation | Source symbol |
|---|---|---|
| Cut off window / bud-stage / exhausted | no order (`CROP_NOT_MATURE`) | `createHarvestWorkOrder` (flowerStandHarvestReady) |
| Grain combine / no flower-scoped cutter | no order or `IMPLEMENT_INCOMPATIBLE` (`flowerHarvestHeaderAllowed` / `flowerCutterBound`) | `createHarvestWorkOrder`, `machineCapabilityVerdict` |
| Cut without a serviceable cooler | order is requeued (`status:'queued'`, `pausedReason: COOLING_REQUIRED`) with a notice; stand intact | `crop-completion.ts` 1430–1475 |
| Successful cut | lot `FL-<order>` in `bunch` with `flowerQuality` snapshot, `grade`, `valueCentsPerUnit`; `cutsThisYear` incremented (or stand cleared on final cut); harvest summary upserted; cut-labour posting written | `applyFlowerHarvestCompletion` |
| Night cold-holding | `flowerQuality` decayed (grade, turgor, damage, remaining vase life); lot quantity/value shrunk when grade drops; `lastFlowerDecayOrdinal` stamped | `crop-quality.ts` 1330–1425 |
| Florist settlement | demand settlement key recorded; lots consumed; leftover stamped cull; revenue posted | `settleFloristDemand` |
| Cull disposal | `consumeInventoryQuantity` removes bunches; `losses` debit at 25 c/bunch | `disposeFlowerLot` |

## Verdict

**Functional** for immediate statefulness (all triggers that exist today mutate persisted implement/order/field/lot/cooler/safety/ledger state; the missing seams are captured in gate 1/7, not cosmetic).

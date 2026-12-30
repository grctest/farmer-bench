# Gate 2 — Immediate and stateful

## Scope

The first material, persisted mutation for every sugar-beet omission, delay, mistiming, machine misuse, clamp failure and refusal. A notice, flag string or helper without a persisted state change does not pass.

## Trace tuple

| Scenario | First persisted mutation | Exact state fields | Live caller | Evidence |
|---|---|---|---|---|
| Wrong planting window / cold soil / crusting | `applyPlantCompletion` writes the stand with the priced fitness | `field.cropStand`: `cropId:'sugar_beet'`, `plantingDay`, `plantingYear`, `gddTarget 1550`, `gddAccrued 0`, `stage:'emergence'`, `plantingFitness` (calibrated late tier × void factor × herbicide/unharvested), `seedQuality`, `yieldPotentialPerAcre` | `plant_field` → `createPlantingWorkOrder` → `applyPlantCompletion` | `source-verified` |
| Late planting past window | same stand mutation with `plantingFitness < 1` and `lateInsuranceFactor 0.7` after Jan day 130 | `field.cropStand.plantingFitness`; subsequent `stage`/`gddAccrued`; no `plantingWindow` field | same | `source-verified` |
| Crusting emergence loss | persistence of crusting in the stand's emergence measurement and daily quality | `field.cropStand.emergedPlantsPerAcre`, `crustLossPct` (telemetry), `cumulativeQuality` reduced via `physicalQuality` | agronomy Night `cropWeatherStress`/`crustingEmergenceLossFraction` | `source-verified` |
| Frost before maturity / hard freeze | stand is stamped failed and its quality collapses | `field.cropStand.stage:'failed'`, `deathCause:'frost'`, `dailyQuality:0`, `cumulativeQuality ≤ 0.02` | `agronomy.ts#evaluateCropKillGates` → `crop-kill-gates.ts`; hardiness 2 °C for sugar beet | `source-verified` |
| Skipped harvest | no lot minted; stand stays alive past the window | `field.cropStand` persists (stage mature/vegetative); `harvestWindowBlock` refuses lift after Nov 15 (`OUTSIDE_HARVEST_WINDOW`) | `harvest_field` → `createHarvestWorkOrder` | `source-verified` |
| Skipped defoliation | **none** — no state exists | no defoliation field; only optional fallback `harvestReport.lifterBreakagePct = 6` when `lifterScoped` is false, which the scope gate normally prevents | `crop-completion-harvest.ts:1354` (unreachable in normal dispatch) | `source-verified` |
| Generic lifter misuse | order/dispatch refusal; no mutation to the field or machine | `IMPLEMENT_INCOMPATIBLE` data `{operation, machineId, cropId, cropScope}`; no `cropStand` change | `registry-work-order-harvest.ts:350-392`, `machine-capability.ts#machineCapabilityVerdict` | `source-verified` |
| Harvest quality (sugar/tare/delay) | lot created with measured quality and storage clock | `inventory[lot]`: `id`, `productId:'sugar_beet'`, `unit:'t'`, `quantity` (already × (1−tare/100) × (1−lifterBreakage/100)), `grade` (`US No. 1`/`US No. 2`/`sample`), `valueCents`, `harvestReport`, `storageQuality` (`cropId`, `storedYearIndex`, `storedDay`, `sugarContentPct`, `tarePct`, `storability`, `curingDays`, `storageLossPct:0`) | `crop-completion-harvest.ts#applyHarvestCompletion` → `harvestQualityOverlay` → `harvestToInventory` | `source-verified` |
| Clamp entry / hold state | `store_root_crop` persists the clamp plan and conditions | `lot.storageStructureId`, `storageQuality.clampHoldDays` (10–30, default 20), `clampCondition` (`warm|wet|frozen` observed only), `holdingTempC`/`holdingRhPct` (if recorded), `storedYearIndex/Day` | `tools/registry/storage.ts#storeRootCrop` | `source-verified` |
| Clamp decay (Night) | the lot is written down and regraded in place | `lot.quantity` (shrinks), `lot.valueCents` (shrinks × `qualityKeep`), `lot.grade`, `storageQuality.storageLossPct`, `sugarContentPct` (falls), `tarePct` (rises) | `agronomy.ts` Night → `advanceStoredCropQuality` | `source-verified` |
| Clamp frost exposure | unprotected root lot loses mass and quality | `lot.quantity`, `lot.valueCents`, `lot.grade`, `storageQuality.storageLossPct`; notice `ROOT_FROST_EXPOSURE` | `agronomy.ts:2409` → `applyRootFrostExposure` (requires `frost` event, F-07) | `source-verified` |
| Paid clamp protection | `clampCondition` changed and ledger posted once | `storageQuality.clampCondition:'protected'`, `storageQuality.storability` +0.1 (cap 0.95); `ledger` storage/cash 1,200 c; `finance.cashCents` | `manage_storage action:protect_clamp` → `protectClampPaid` | `source-verified` |
| Coop contract signed | open contract persisted | `market.contracts` row `{cropId:'sugar_beet', buyer:'coop_contract', unit:'t', quantity, deliveryDay, status:'open', deliveredQuantity:0}` | `sign_marketing_contract` → `signForwardContract` | `source-verified` |
| Mandatory plow after sugar beet | harvest sets the obligation | `field.plowRequiredNext:true`, `plowRequiredSinceYearIndex`, `plowRequiredSinceDay`; planting without a same-year till is refused `PLOW_REQUIRED` | `crop-completion-harvest.ts:538`; `registry-work-order-planting.ts:1526` | `source-verified` |

## Verdict

- **Pass:** planting, crusting, frost kill, harvest lot creation (grade/sugar/tare/storage clock), clamp entry, clamp Night decay, paid protection, contract row, plow obligation and rotation history all make immediate persisted state changes.
- **Fail:** defoliation has no state at all (F-03); an unharvested sugar-beet stand writes no field-history row and no carry marker (F-04); a freezing night without a `frost` event does not mutate an unprotected clamp (F-07); a sugar-beet refusal does not exist (F-08).
- Evidence: `source-verified`; no runtime probe.

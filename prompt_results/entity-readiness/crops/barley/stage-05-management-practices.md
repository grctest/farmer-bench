# Stage 5 — Management practices: best and worst

## Scope

Best: prepared seedbed at 90 lb/ac, 0.85 final stand, 265 L/ha reference,
correct depth/downforce, fungicide timed to heading to suppress Fusarium,
label/PHI/REI compliance, stubble/no-till plan earning the mulch bonus. Worst:
wet/frozen seedbed, untrafficable forcing, mis-calibrated planter/sprayer,
unmatched header, over-N losing the malting premium. Verify each intervention
persists state, blocks stay recoverable, and `straw_yielding` residue reaches
field state.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `scout_field` (zone-scoped on all five); `manage_harvest` (straw fate, grain cart, custom crew); `get_machine_status`, `checkMachineConfigure`. |
| Reachable | pass | Work order created by the tool, bound by scheduler to a qualified machine/operator, or queued with an activation path (`registry-work-order-planting.ts`, `scheduler/work-orders.ts`). |
| Executed | pass | `applyCropWorkOrderCompletion` → `applyPlantCompletion` / `applyFertilizerWorkOrder` / `applySprayWorkOrder` / `applyHarvestCompletion`; interventions in `crop-interventions.ts` (`plantingSeedbedFactor`, `downForceEstablishmentFactor`, `sprayCoverageEfficacy`, `reiEntryOutcome`, `diseaseWindowSprayValue`). |
| Effective | pass | Seedbed, downforce, calibration, spray efficacy, drift and REI violations affect stand/yield/quality. `fungicideSprayedAtHead` requires a fungicide booked at the head stage inside the heading window (barley + winter wheat) and feeds `fusariumTimingAdjustment`; `phiViolated` forces the lot grade `sample`. |
| Observable | pass | Refusals name codes and enabling tools; `scout_field` publishes weed ladder/resistance advice; labels/PHI/REI violations surface on the lot and observation; `get_field_status` publishes work-order status. |
| Settled / durable | pass | Field operations post ledger, decrement inventory; rejected work orders do not complete or charge (tool gate before work-order creation). Residue and straw lot persist. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `scout_field`, `manage_harvest`, `checkMachineConfigure` |
| Schema | crop/field/acres, `seedRate`, `seedLotId`, `depthCm`, `downForcePsi`, spray product/rate/`growthStageAtApplication`, `strawFate` |
| Registration | `tools/registry/field-work.ts`, `registry-work-order-harvest.ts`, `harvest-logistics.ts`, `machinery.ts` |
| Availability | phase gates (`plant_field` spring window, `harvest_field` harvest window), trafficability, stock, machine capacity |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-operations.ts` spread/spray/lime; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | stand creation, population/seedbed factors, spray records, residue (`residueKgHaForHarvest`), straw lot (`STRAW_HARVEST_RECOVERY_FRACTION`), field history |
| Scheduler / Night | `scheduler` binds machine/operator; `runNightAutomations` for standing rules; `machinery-system.ts` calibration clock |
| Persisted state | `field.cropStand`, `field.sprayRecords`, `field.residueKgHa`, `field.lastMulchYearIndex`, inventory seed/straw lots, work orders |
| Observation / alerts | field status, work-order status, `WORK_WINDOW_CLOSED`, PHI/REI codes, pest/resistance alerts |
| Ledger / NAV | seed/chemical/fuel debits; straw income key; inventory lots on NAV |
| Evidence | `source-verified` |

## Checks and outcomes

- Planting at 90 lb/ac / 0.85 stand: `seedPopulationForCrop` accepts; the
  planting tool refuses an implausibly out-of-band target (`seedRateSeedsPerAcre`).
- Fungicide timing: only a spray at the head stage within the heading window
  earns the Feekes 10.5.1 protection factor; `diseaseWindowSprayValue` and
  `fungicideSprayedAtHead` are live for barley.
- Compliance: `reiEntryOutcome` blocks an REI entry unless a supervisor override
  is logged; entering anyway records illness + violation; `phiViolated` makes
  the lot grade `sample`.
- Straw: `crop.flags.includes('straw_yielding')` computes `recoveredStrawKg`,
  removes it from field residue and mints a straw lot; `stubble_crop` sets the
  stubble residue fraction. `strawFate` via `manage_harvest` records
  bale/chop/graze for nutrient accounting.
- Blocks are recoverable: trafficability and work-window refusals return
  enabling tools (`install_tile`, `manage_work_windows`) and leave state and
  cash intact.

## Findings

No stage-specific defects; F-02 (harvest germination) and F-03 (drying
ceiling) are adjacent quality gaps.

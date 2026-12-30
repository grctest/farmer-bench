# Gate 2 — Immediate and stateful

**Verdict: Functional (source-verified).** Each recovery action's first effect is a persisted state mutation on a named record, not a notice or projection.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `manage_livestock` `treat` (`product`, `doseMlPerHead`, `doseMgPerKg`, `route`, `durationDays`, `withdrawalTicks`, `animalIds`); `manage_livestock` `drench` (`product`, `refugiaShare`); `manage_sprayer` `clean`/`rinsate` (`machineId`, `legal`); `repair_machine` (`machineId`, `conditionGain`, `vendor`, `workerId`, `express`); `manage_shop` `open`/`complete` (`machineId`, `partId`, `jobId`); `manage_storage` `dry`/`dry_batch` (`lotId`, `targetMoisturePct`, `availableHours`, `structureId`); `plant_field` (`fieldId`, `crop`, `seedUnits`, `replant`); `cull_livestock` / `remove_perennial_block`; `manage_predation` `dispose`; `run_residue_test` (`lotId`, `testKind`) |
| Registration/availability predicate | Same as gate 1: phase M/A/E (plant `*`), livestock tools gated by `state.livestock.length > 0`, `hasDomain` prerequisites, external-labor gate for `hire_contractor` only |
| Handler | Same handler map as gate 1; every listed handler returns a new `state` object rather than mutating in place |
| Engine mutation (first persisted effect) | `treat`: appends `TreatmentRecord` to `herd.treatments`, appends `treatmentPrecision`, clears `mastitis` when `clearsCondition`, stamps individual `withdrawalUntilDay`; `clean`: removes machine residue fields and per-machine contamination, updates `contaminationByField`; `repair`: condition change + `withRecomputedResale` + `outOfService`/`readyTick`; `dry`: lot `moisturePct`/`quantity`/`grade`/`valueCents`/`dryingFeePaidCents`; `plant replant`: replaces `cropStand` with new planting day; `cull`: head and proportional value removed; `removeBlock`: `perennialBlock` removed and structure removed; `dispose`: `disposalMethod` set + care task recorded; `run_residue_test`: `residueTestResult` written |
| Scheduler/Night caller | `engine/scheduler/index.ts` applies completed orders; `engine/livestock-tick.ts` writes `clinicalSick`/SCC/withdrawal; `engine/machinery-system.ts` completion pass; `engine/crop-operations.ts` from work-order completion; `engine/waste-system.ts` Night charges |
| Persisted state | `herd.treatments`/`treatmentPrecision`/`clinicalSick`; `sprayerHygiene`; `machinery.machines[]`; `inventory[]`; `fields[].cropStand`/`perennialBlock`/`fieldHistory`; `programsState.funds`/`applications` markers; `ledger.postings` |
| Observation/alert | `get_observation` rebuilds views from persisted state every call; withdrawal/clinical-sick alerts; `get_food_safety_status`; `get_machinery_status`; `manage_sprayer status`; `manage_storage` status; `get_waste_status` |
| Recovery action | All recovery actions mutate their target record before returning; no "dry-run" path reports a false success (`dry_run` is only accepted on tools declaring it) |
| Buyer/disposal gate | `livestockSaleGate` reads persisted `treatments`/`clinicalSick`; `effectiveGradeForLot` reads persisted lot fields; `machineSaleQuoteCents` reads persisted `condition`; `checkLivestockSaleAllowed` reads persisted records |
| Ledger/NAV settlement | Persisted mutation is reflected in the same or next `computeNav` call; ledger posts inside the same handler for paid actions; refusal paths return the unchanged state |
| Exact source symbol(s) | `livestock-health.ts#recordTreatment`; `sprayer-hygiene.ts#cleanSprayer`; `machinery.ts#repairMachine`; `drying.ts#dryGrainLot`; `crop-completion.ts#applyPlantCompletion`; `livestock-value.ts#removeHeadAndValue`; `perennial-blocks.ts#removeBlock`; `predation.ts#chooseDisposalMethod`; `food-safety.ts#withResidueRetestResult` |
| Evidence class | `source-verified` |

## Per-surface verdict

| Surface | First persisted mutation | Verdict |
|---|---|---|
| Treatment | `herd.treatments` + `treatmentPrecision` (+ individual withdrawal stamp) | Stateful |
| Cleanup | machine residue + contamination maps | Stateful |
| Repair | `condition`/resale/outOfService/readyTick (+ shop job record) | Stateful |
| Drying | lot moisture/quantity/grade/value + fee stamp | Stateful |
| Replant | new `cropStand` and planting history | Stateful |
| Cull / block removal | head/value or block/structure removal | Stateful |
| Disposal | disposal method + care task + ledger fee | Stateful |
| Residual test | `residueTestResult` persisted + fee post | Stateful |

## Caveats

- `manage_sprayer residue_test` is an exception: it returns an advisory result without state mutation (F6).
- The spray-residue *refusal* gate is not a mutation and is not wired (F1).

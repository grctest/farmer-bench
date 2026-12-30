# Gate 1 — Triggerable and reachable

**Verdict: Functional (source-verified).** Every recovery and residual-damage surface named by the prompt is reachable through a registered public tool, a Night pass or a persisted state. No recovery depends on an unreachable helper, with the exception of the residue *refusal* gate (F1), which is a refusal path, not a recovery action.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `manage_livestock` (`treat`, `drench`, `sell`, `depopulate`; phase M/A/E); `manage_sprayer` (`clean`, `rinsate`, `notify`; phase M/A/E); `repair_machine` (M/A/E); `manage_shop` (`open`, `complete`; M/A/E); `manage_storage` (`dry`, `dry_batch`, `aerate`; M/A/E); `plant_field` (phase `*`); `terminate_crop` / `activate_work_order` / `resume_work_order` (M/A/E); `cull_livestock` (M/A/E); `remove_perennial_block` (M/A/E); `manage_predation` (`dispose`; M/A/E); `run_residue_test` / `cancel_residue_test` / `dispose_residue_failed_lot` (M/A/E); `sell_spot` (E); `settle_elevator`, `sell_direct`, `sell_product` (M/A/E) |
| Registration/availability predicate | `registry.ts#TOOL_REGISTRY` sorts all entries; `availableToolsForState` filters by `isToolAvailableInPhase`, `tool.available(state)`, prerequisite domain (`hasDomain`) and the external-labor gate. Livestock mutation tools require `state.livestock.length > 0` and domain `livestock`; `manage_sprayer`, `repair_machine`, `manage_storage`, `manage_shop`, `perennial` tools have no hidden gate; `sell_product` also stays available for processed goods/apiary/product lots |
| Handler | `registry-livestock-husbandry.ts#treatLivestock`, `registry-livestock-parasites.ts` (drench), `registry/sprayer-hygiene.ts` (`manage_sprayer`), `registry/machinery-repair.ts` (`repair_machine`), `registry/shop.ts` (`manage_shop`), `registry/storage.ts` (`dryBatch`), `registry-work-order-planting.ts` (`createPlantingWorkOrder`), `registry/animal-care.ts` (`cull_livestock`), `registry/perennial-blocks.ts` (`remove_perennial_block`), `registry/predation.ts` (`manage_predation`), `registry/food-safety-residue-lab.ts` |
| Engine mutation | `recordTreatment`; `cleanSprayer`/`disposeRinsate`/`recordContamination`; `repairMachine`/`openRepairJob`/`completeRepairJob`; `dryGrainLot`; `applyPlantCompletion`/`applyFieldOperationCompletion`/`autoResumeDecision`; `removeHeadAndValue`; `removeBlock`; `chooseDisposalMethod`; `environmentalQualityBreakdown` |
| Scheduler/Night caller | `engine/scheduler/index.ts` advances/complete work orders and runs carry-over; `engine/livestock-tick.ts` applies withdrawal/clinical-sick/SCC; `engine/waste-system.ts` Night inspection charges missed duties; `engine/machinery-system.ts` resumes paused orders after repair; `engine/drying.ts` Night hot/wet clocks; `engine/market-system.ts` Night co-storage risk |
| Persisted state | `herd.treatments`, `herd.treatmentPrecision`, `herd.clinicalSick`, `herd.individuals[].withdrawalUntilDay`; `extendedSystems.sprayerHygiene`; `machinery.machines[].condition`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`; `inventory[].moisturePct`, `grade`, `dryingFeePaidCents`, `storageQuality`, `residueTestResult`; `fields[].cropStand`, `fieldHistory`; `fields[].perennialBlock`; waste/spill/duty markers |
| Observation/alert | `observe.ts#buildObservation`, `observe-alerts.ts` (withdrawal, machine breakdown, dead stock overdue, wet holding, repair ready), `observe-views.ts#projectExternalities` (residue NAV constants and values), `get_food_safety_status`, `get_nav_breakdown`, `manage_sprayer status` |
| Recovery action | All named above are reachable; `get_*` reads disclose first. `sprayResidueRefusal` (F1) is the only documented recovery/refusal gate with no caller. |
| Buyer/disposal gate | `livestock-sale-gate.ts#livestockSaleGate`, `food-safety.ts#finishedGoodSaleBlock` / `#lotGradeHoldQuarantineBlock`, `sprayer-hygiene.ts#sprayResidueRefusal` (not wired), `refusedLotDisposal`, `chooseDisposalMethod` |
| Ledger/NAV settlement | `postLedgerEntry` / `postOnceKeyedLedgerEntry`, `computeNav` / `environmentalQualityBreakdown`, `machineSaleQuoteCents`, `settledLotPriceCents` |
| Exact source symbol(s) | `registry.ts#availableToolsForState`, `#TOOL_REGISTRY`, `runner/dispatcher.ts#invokeTool`, `runner/tool-validation.ts#validateToolArgs` |
| Evidence class | `source-verified` |

## Per-surface reachability verdict

| Recovery / authority | Public path reachable? | Night/scheduler path reachable? | Verdict |
|---|---|---|---|
| Treatment | `manage_livestock treat` / `drench`, `husbandry_task` | Night advances withdrawal, SCC and clinical-sick | Reachable |
| Cleanup | `manage_sprayer clean` / `rinsate`, `spray_field` with `uncleanOverride` | Night/observation alerts | Reachable; field refusal gap F1 |
| Repair | `repair_machine`, `manage_shop open/complete` | `machinery-system` resumes paused orders | Reachable |
| Drying | `manage_storage dry/dry_batch`, `store_grain` | Night wet/silo clocks | Reachable |
| Replant/resume | `plant_field replant`, `terminate_crop`, `activate_work_order` | Scheduler carry-over cancels expired pauses | Reachable |
| Cull / replace | `cull_livestock`, `manage_livestock sell`, `remove_perennial_block` | Mortality/details paths | Reachable |
| Disposal | `manage_predation dispose`, `euthanize_livestock`, `collect_waste` | Night waste inspection and disposal compounding | Reachable |
| Residual NAV | `get_nav_breakdown`, `run_residue_test` | `computeNav` / observation | Reachable |

## Coverage caveats

- `sprayResidueRefusal` is registered as an exported helper but has no handler or outlet caller; calling it requires code change, not a tool call.
- No runtime probe was run to exercise any of these tools; reachability is proven from the registry/handler wiring.

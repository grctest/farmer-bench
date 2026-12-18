# Gate 1 - Triggerable and reachable

**Verdict: Partially functional.** Every materially priced unsound/dead-stock/spill/insurance state except the notice-to-comply chain is reachable through a public tool or Night pass. Helper-only surfaces are named as such.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | `record_spill`, `contain_spill`, `collect_waste`, `get_waste_status`, `get_spill_status`, `manage_predation` (register/install/dispose/hygiene/status), `husbandry_task` (dispose), `donate`, `send_to_processing`, `cull_livestock`, `process_livestock`, `dispose_contaminated_eggs`, `dispose_expired_finished_good`, `activate_pollution_rider`, `enroll_non_crop_policy`, `claim_non_crop_loss`, `get_non_crop_insurance`, `report_crop_loss`, `claim_prevented_planting`, `get_food_safety_status`, `sample_lot`. Schemas are the closed provider schemas built by `src/farmbench/tools/registry.ts#fallbackInputSchema`/`#withRequiredArgs`, exported by `#exportToolSchemas` and enforced at dispatch by `src/farmbench/runner/tool-validation.ts#validateToolArgs`. |
| Registration/availability predicate | All above live in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `#availableToolsForState` filters by phase, `available(state)`, `prerequisite` domain and `LIVESTOCK_ONLY_TOOLS`. `send_to_processing` is herd-gated; `cull_livestock`/`process_livestock` declare `available: (state) => state.livestock.length > 0`; `manage_predation` is registered in the livestock domain without a herd gate but its actions refuse `UNKNOWN_HERD`/`NOT_FOUND` for an unregistered herd; `donate`, `record_spill`, `contain_spill`, `collect_waste` and the reads are always advertised. |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (waste tools), `src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareEntries`, `src/farmbench/tools/registry/community.ts#communityToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`, `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`. |
| Engine mutation | `record_spill` appends to `extendedSystems.waste.spills`; `contain_spill` stamps `containedAt` and calls `src/farmbench/engine/waste-system.ts#chargeWasteDuty`; `collect_waste` stamps `lastCollectionDay/YearIndex` and charges `container_return`; `donate` removes lot quantity and writes `extendedSystems.foodBank`; `manage_predation dispose` calls `src/farmbench/engine/predation.ts#chooseDisposalMethod`; `husbandry_task dispose` posts renderer/compost cost and retires dead individuals; `activate_pollution_rider` persists `extendedSystems.pollutionRider`; insurance claims write policy claim fields or `programsState.funds` keys. |
| Scheduler/Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advancePredationNight`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight` calls `advanceWasteNightTick`; `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `disposalCompoundingNight` and `communityComplaintsNight` (which calls `resetFoodBankIntake`); `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls `settleDuePreventedPlanting` and `settleDueNonCropPremiums`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` settles crop indemnity on day 365. |
| Persisted state | Waste spills and collection stamps; `programsState.applications` markers (`waste_collection_missed:<ordinal>`, `waste_liability_posted:<spill>`, per-tick stamps, `waste_notice_fine:<year>:<day>`, `waste_inspection_duty:<year>:<day>:<kind>`, `unsafe_forage_disposal:<lot>:<year>`); `programsState.funds` (posted spill cents, claim keys, `pp_paid:*`, `pp_claim:*`, `pp_acres:*`, `pp_claimed:*`, `pp_policy:*`, non-crop settled keys); `extendedSystems.waste`, `.pollutionRider`, `.foodBank`, `.disposalCompoundedMovementIds`; lot `grade`, `quarantined`, `hazardAssay`, `lotHoldUntilTick`, `residueTestResult`, `refusalReason`; herd `disease`, `treatments`, `movements`, `care.recentTasks`, `predation`. |
| Observation/alert | `src/farmbench/engine/observe-views.ts#buildObservationTail` merges `predationAlerts`, `environmentalReadinessAlerts`, `manureAlerts`, `apiaryAlerts`; every notice is normalised by `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `get_food_safety_status` publishes withdrawal countdowns, lot holds, traceability and apiary withdrawal; `get_waste_status` publishes the Night due authority; `get_spill_status` publishes spill reportability. |
| Recovery action | `contain_spill`; `collect_waste`; `manage_predation action=dispose`; `husbandry_task task=dispose`; `dispose_contaminated_eggs`; `dispose_expired_finished_good`; `activate_pollution_rider`; `file_report` (notice); `sample_lot` (identity evidence only); insurance `report_crop_loss`/`claim_non_crop_loss`/`claim_prevented_planting`; `enroll_non_crop_policy`. |
| Buyer/disposal gate | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#lotGradeHoldQuarantineBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`; `src/farmbench/engine/community.ts#neighbourSaleBlock`, `#donationOutletDecision`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#refusedSaleDisposal`. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (balance enforced), `#payOrAccrue`, `#postCappedLiabilityOnce`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`, `#bankruptcyReason`. |
| Exact source symbol | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `#record_spill` handler in `operationsToolEntries`, `src/farmbench/engine/predation.ts#advancePredationNight`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`. |
| Evidence class | source-verified for all symbols above; committed-artifact for the design descriptions in `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/finance-night.md`; no runtime-probed claim. |

## Reachable trigger inventory

| Trigger | Reached by | Reachable now? | Evidence |
|---|---|---|---|
| Reportable spill | `record_spill` (phase `*`, quantity >= `SPILL_REPORT_THRESHOLD_QUANTITY` 1) | Yes | source-verified `operationsToolEntries` and `src/farmbench/engine/waste-system.ts#spillReportStatus` |
| Spill containment and cleanup cost | `contain_spill {spillId}` | Yes | source-verified; `ALREADY_CONTAINED` on replay |
| Missed waste collection | `collect_waste` stamps the pickup; the Night sweep derives the due day | Yes, notice only | source-verified `advanceWasteNightTick` |
| Dead stock | Night mortality appends `kind: 'death'` movements | Yes | source-verified `src/farmbench/engine/livestock-tick.ts` |
| Honey withdrawal / residue hold | `manage_bees` treatment, then `harvestApiaryHoney` stamps `honeyWithdrawalUntilTick` | Yes | source-verified `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Egg contamination | `perform_species_chore collect_eggs` or automation egg collection stamps `quarantined`/`eggContaminationPct` | Yes | source-verified `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/automation-effects.ts` |
| Milk quarantine / dump | `manage_dairy` product spill and tank temperature | Yes | source-verified `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` |
| Pollution rider | `activate_pollution_rider {capCents}` | Yes | source-verified `operationsToolEntries` in `src/farmbench/tools/registry/manure.ts` |
| Condemned/diseased animal at every animal outlet | `send_to_processing`, `cull_livestock`, `process_livestock`, `manage_livestock action=sell` | Yes | source-verified `livestockSaleGate` callers in `markets.ts`, `animal-care.ts`, `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-depth.ts` |
| Donation | `donate` product/cash | Yes | source-verified `communityToolEntries` |
| Waste inspection | Night pass when a spill or dead stock is overdue | Yes | source-verified |
| Notice-to-comply fine | Requires a `NOTICE_TO_COMPLY` notice | **No producer exists** | source-verified by repository-wide symbol search: the only references are the reader in `advanceWasteNightTick` and its exports |
| Feed-diversion / custom-slaughter / salvage lot outlets | `SharedConsumptionOutlet` names; `resolveDroughtOutlets` advisory only | **No lot-moving caller** | source-verified `src/farmbench/engine/food-safety.ts#SharedConsumptionOutlet`, `src/farmbench/engine/water-rights.ts#resolveDroughtOutlets` |

## Helper-only gaps

- `src/farmbench/engine/waste-system.ts#spillHoursElapsed` and `#spillResponseMet` are used only by `src/farmbench/engine/automation.ts` (automation alerts), not by the Night liability path; the spill penalty does not depend on response time.
- `src/farmbench/engine/waste-system.ts#deadStockConditionSeverity` is live in predation/husbandry/observation, but the waste inspection uses a fixed `0.5` severity (see gate 3).
- `src/farmbench/engine/waste-system.ts#expiredProductApplied` and `#manureStorageSafe` are called from the manure storage tool/status, not from the disposal settlement.

## Refusal, disposal cost, liability settlement and anti-laundering verdict

- Refusal: reachable and structured for lots, animals, milk and honey.
- Disposal cost: reachable and once-keyed where a disposal tool exists.
- Liability settlement: reachable for spills and disposal compounding; not reachable for notice fines.
- Anti-laundering: the shared gate covers donation, neighbour sale, milk, insurance and collateral; the withdrawal leg is missing at donation/neighbour sale (see gate 8).

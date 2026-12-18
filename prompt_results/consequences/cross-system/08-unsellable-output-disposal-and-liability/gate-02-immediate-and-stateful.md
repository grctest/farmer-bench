# Gate 2 - Immediate and stateful

**Verdict: Fully functional.** Every audited trigger writes persisted state that the downstream refusal, disposal or liability reader consumes. No trigger was found whose only effect is a returned message.

## Complete trace tuple

| Tuple element | Record |
|---|---|
| Public tool/action and schema | `record_spill {material, quantity, unit, fieldId?}`, `contain_spill {spillId, dutyKind?}`, `manage_predation action=dispose {herdId, method}`, `husbandry_task task=dispose {herdId, method}`, `donate {neighbourId, product, quantity, lotId?, actingAs}`, `activate_pollution_rider {capCents}`, `dispose_contaminated_eggs {lotId}`, `dispose_expired_finished_good {lotId}`, `send_to_processing {species, headCount, herdId?, pickupDay?}`, `claim_non_crop_loss {policyId, ...}`, `report_crop_loss {policyId, lossDay, lotId?}`. Schemas are the closed registry schemas (see gate 1). |
| Registration/availability predicate | `availableToolsForState` phase gate: waste tools `*`/`M/A/E`; `manage_predation` `M/A/E`; `send_to_processing` `M/A/E` + livestock herd gate; insurance tools `M/A/E` or `*` for reads. |
| Handler | See gate 1 handler list. |
| Engine mutation | `record_spill`: appends `{id: SP-<n>, material, quantity, unit, fieldId?, recordedAt: clock, reportingThresholdStatus: 'unconfigured'}`. `contain_spill`: sets `containedAt` then `chargeWasteDuty`. `manage_predation dispose`: `pay(...)` then `recordDisposalCareTask` then `predation.disposalMethod`. `husbandry_task dispose`: `payCost`, late fine, health debit, dead-individual retirement, care task. `donate`: subtracts lot quantity/value, appends `FoodBankIntakeState.donations`, raises neighbour standing and reputation. `activate_pollution_rider`: debits premium and writes `pollutionRider`. `send_to_processing`: `removeHeadAndValue` and a `processing` scheduled receivable. |
| Scheduler/Night caller | `advancePredationNight` (labor Night), `advanceWasteNightTick` (finance covenant tail), `disposalCompoundingNight` (finance lifecycle opener), `resetFoodBankIntake` (community complaints Night), `settleDuePreventedPlanting`/`settleDueNonCropPremiums` (settlement sweeps), `insuranceSettlementNight` (day 365). |
| Persisted state | All fields in gate 1's "Persisted state" row. Each is a plain JSON field on `FarmState`, validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (waste via `assertWasteState`, food bank via `assertFoodBankIntake`, insurance via `assertInsuranceState`, division of state in `assertProgramsState`). |
| Observation/alert | The first effect is readable: `get_spill_status` returns the spill with `reportStatus`; `get_food_safety_status` returns holds/lineage/withdrawal; `get_waste_status` returns the Night due authority; `buildObservationTail` carries notices for `SPILL_PENALTY`, `COLLECTION_MISSED`, `WASTE_INSPECTION`, `DEAD_STOCK_OVERDUE`, `PREDATION_EVENT`. |
| Recovery action | `contain_spill`; `husbandry_task dispose`; `manage_predation dispose`; `dispose_contaminated_eggs`; `dispose_expired_finished_good`; `activate_pollution_rider`; insurance claim tools. |
| Buyer/disposal gate | The first effect is exactly what `lotConsumptionBlock`, `livestockSaleGate`, `milkOutletBlock`, `honeyTradeBlocked` and `processorDeliveryAcceptance` read. |
| Ledger/NAV settlement | First-effect mutations are book/state writes; cash postings occur at the recovery step (`chargeWasteDuty`, disposal postings, rack rider premium). `computeNav` reads inventory/livestock value so removals move NAV once. |
| Exact source symbol | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/community.ts#deriveDonationTransferId`, `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`. |
| Evidence class | source-verified; no runtime-probed claim. |

## Exact first effects

| Trigger | First persisted effect | Read by |
|---|---|---|
| Reportable spill | `waste.spills[]` row with `recordedAt` and `reportingThresholdStatus: 'unconfigured'` | `assertWasteState`, `advanceWasteNightTick`, `get_spill_status` |
| Missed collection | `waste_collection_missed:<dueOrdinal>` in `programsState.applications` plus one `COLLECTION_MISSED` notice | `advanceWasteNightTick` (once per due ordinal), observation |
| Uncontained spill Night | `waste_liability_posted:<spillId>` in `programsState.funds` plus per-tick application stamp and `SPILL_PENALTY` notice | next Night's `alreadyPostedCents`, `get_spill_status` |
| Dead stock | `kind: 'death'` movement on the herd | `uncollectedCarcassCount`, `deadStockDisposalGate`, `staleDisposalClock`, `advanceWasteNightTick` overdue check |
| Disposal | `dispose` care task | the paired-death clear in every dead-stock reader |
| Honey hold | `honeyWithdrawalUntilTick` on the apiary entry, later `lotHoldUntilTick` on the lot | `lotHoldActive`, `apiarySaleBlocked`, `lotConsumptionBlock` |
| Egg contamination | lot `quarantined: true`, `hazardAssay: 'contaminated'`, `eggContaminationPct` | `lotFoodSafetyBlock`, `lotGradeHoldQuarantineBlock`, `eggLotContaminationShare` |
| Milk spill | milk lot `quarantined: true` | `milkOutletBlock`, `lotFoodSafetyBlock` |
| Pollution rider | `extendedSystems.pollutionRider {active, capCents}` plus insurance premium debit | `pollutionRiderFor`, `wasteNightLiabilityAccrualCents`, observation |
| Processor delivery | herd head/value reduced, `processing` scheduled item | `settleDueProcessing`, `computeNav` |
| Non-crop claim | `programsState.funds[noncrop_settled:<...>]` and cash/other_income posting | replay guard in the handler |

## Bypass attempts

- A caller cannot clear a hold by passing `grade`, `holdUntilTick`, `quarantine`, `price` or `buyer`: `src/farmbench/engine/food-safety.ts#ignoredLotOutletArgs` echoes them and the gate reads only persisted fields (**source-verified**).
- `record_spill` cannot be used to clear anything; it only adds liability.
- No first effect depends on a caller label.

## Gaps

None at this gate: the only trigger whose first effect is not consumed downstream is the notice-to-comply notice, which cannot be created at all (gate 1).

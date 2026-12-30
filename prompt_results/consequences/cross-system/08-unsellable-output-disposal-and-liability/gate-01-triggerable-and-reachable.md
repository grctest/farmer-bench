# Gate 1 — Triggerable and reachable

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Partial.** Every required condemned / contaminated / dead-stock / spill state has at least one public tool or Night caller, but three advertised surfaces are unreachable or advisory-only.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action + schema | `dispose_contaminated_eggs` (`species-husbandry.ts:113`); `sample_lot` (`markets-specialty.ts:632`); `contain_spill` / `record_spill` / `collect_waste` / `get_spill_status` / `get_waste_status` (`operations.ts:79,231,402`); `donate` (`community.ts:1415`); `trade_with_neighbour` (`community.ts:910`); `sell_spot`/`sell_direct`/`sell_product`/`sell_bulk_lot`; `manage_predation` action=dispose (`registry/predation.ts:108`); `cull_livestock` / `process_livestock` (`animal-care.ts:997,1173`); `send_to_processing` (`markets.ts:1880`); `run_residue_test` (`food-safety-residue-lab.ts:189`); `claim_non_crop_loss` (`insurance.ts:1696`); `claim_prevented_planting` (`insurance.ts:840`) |
| Registration / availability predicate | `TOOL_REGISTRY` sorted, per-tool `available` predicates run in `availableToolsForState`; providers filtered by `providerVisibleTools`; dispatcher validates closed schema via `validateToolArgs` (`tool-validation.ts`) and gates phase/bankruptcy in `invokeTool` |
| Handler | Each public tool handler resolves state-derived ids (never caller truth); `donation` uses `resolveDonationLot`; `sample_lot` returns identity gates; `contain_spill` calls `chargeWasteDuty`; `manage_predation` calls `chooseDisposalMethod` |
| Engine mutation | `lotGradeHoldQuarantineBlock`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `livestockSaleGate`, `advanceWasteNightTick`, `disposeRefusedLot`, `disposeContaminatedEggs`, `claimPayoutCents` |
| Scheduler / Night caller | `advanceWasteNightTick` called from `finance/lending-night.ts:237`; `advanceWasteInspectionNight` from `automation.ts:515` via `runNightAutomations` (`scheduler/index.ts:2326`); `resetFoodBankIntake` and `advanceDisposalCompounding` from `finance/lifecycle-night.ts:24,46`; `advancePredationNight` on Night |
| Persisted state | `inventory[].grade`, `quarantined`, `refusalReason`, `lotHoldUntilTick`, `residueTestResult`, `origin`; `herd.disease`, `treatments`, `care.recentTasks`, `predation`; `extendedSystems.waste.spills`, `lastCollectionDay`; `extendedSystems.foodBank.donations`; `programsState.applications` once markers |
| Observation / alert | `buildObservation` → `predationAlerts` (dead-stock countdown), notices (`COLLECTION_MISSED`, `SPILL_PENALTY`, `WASTE_INSPECTION`, `DISPOSAL_COMPOUND`, `UNSAFE_FORAGE_REFUSED`), `get_food_safety_status`, `get_waste_status`, `get_spill_status` |
| Recovery action | `sample_lot` / `run_residue_test` / `dispose_contaminated_eggs` / `contain_spill` / `collect_waste` / `manage_predation action=dispose` / `donate` (refused) / `dispose_expired_finished_good` |
| Buyer / disposal gate | `lotConsumptionBlock` → `sharedOutletLotBlock` → `disposeRefusedLot`; `livestockSaleGate` before head removal |
| Ledger / NAV settlement | `postLedgerEntry` / `postOnceKeyedLedgerEntry` (fines, losses, veterinary, utilities); `computeNav` refused-lot haircut |
| Exact symbol | `food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`, `#sharedOutletLotBlock`; `livestock-sale-gate.ts#livestockSaleGate`; `waste-system.ts#advanceWasteNightTick`; `predation.ts#chooseDisposalMethod`; `community.ts#neighbourSaleBlock`; `insurance-engine.ts#preventedPlantingPaidKey` |

## Reachability gaps

1. **`NOTICE_TO_COMPLY` has no producer.** `advanceWasteNightTick` reads `notice.code === 'NOTICE_TO_COMPLY'` (`waste-system.ts:624`) but no current source writes that code. The 14-day fine clock cannot be triggered from a playable run.
2. **Waste seam absent from the standard opening.** `buildStartingState` initialises `extendedSystems` with only `wellbeing` (`scenario.ts:795`). `advanceWasteNightTick` returns immediately without `extendedSystems.waste`. The seam only appears after `collect_waste` / `record_spill` / `contain_spill` / burst containment.
3. **Feed-diversion, custom-slaughter and salvage outlets are advisory only.** `feed_diversion`, `custom_slaughter` and `salvage` are `SharedConsumptionOutlet` values used only in `resolveDroughtOutlets` (`water-rights.ts:604`) and the milk outlet advisory enum (`dairy-operations.ts:774`); no public tool routes inventory through them as a disposal gate.

## Gate outcome

**Partial** — the core unsellable-output states (contaminated egg lot, held/unsound lot, diseased/withdrawn herd, undisposed carcass, reportable spill, expired finished good) are triggerable and reachable through public tools earlier; the notice-to-comply clock and the feed/slaughter/salvage outlets are not.


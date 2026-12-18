# Gate 2 - Immediate and stateful

**Verdict: PASS**

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days.

## Trace tuple

| Trigger | Public tool/action | Handler -> first engine mutation | Persisted first effect | Gate that reads it next |
|---|---|---|---|---|
| Treated animal | `manage_livestock` action `treat` / `husbandry_task` | `src/farmbench/engine/livestock-health.ts#recordTreatment` | treatment record with start tick and withdrawal length on `herd.treatments` | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` -> `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` -> `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Disease introduction | Night `advanceHerdDisease` via `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | `disease.severity`, `daysRemaining`, automatic quarantine stamp | same gate (`QUARANTINE_BLOCK`); `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Clinical sickness | Night tick | `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` writes `clinicalSick` only on change | persisted herd flag | gate returns `CLINICAL_SICK` before cash/head |
| Pledged lot/machine | `record_collateral_pledge` | `src/farmbench/engine/lender.ts#recordCollateralPledge` | `collateral_pledge:<id>` in `programsState.applications` | `#lienSaleGuard`, `#lienSaleStatusForLot`, `#fishLienSaleGuard` |
| Buyer penalty | contract shortfall / deferred-pay settlement | `src/farmbench/engine/marketing-contracts.ts` writes `buyer_default:<contractId>` and `#blacklistedBuyers`; `#recordDefaultReputation` | standing record and blacklist entry | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` |
| Lot quality | harvest, storage dry/aeration, contamination | `src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` | lot `grade`, `moisturePct`, `refusalReason`, `storageQuality`, egg contamination stamp | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` |
| Elevator settlement | `settle_elevator` | `src/farmbench/engine/elevator.ts#persistElevatorSettlement` | one `elevator.settlements` row keyed by `elevatorSettlementTicketId` | replay guard in the handler before lot lookup |
| Processor capacity | `send_to_processing`, `manage_processor_queue`, auction | `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` | `extendedSystems.processorSlotLedger[<processorId>:<year>-<day>]` | `#processorCapacityGate` / `#processorDeliveryAcceptance` before `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Custom work | `record_ancillary_income` | `src/farmbench/engine/finance.ts#recordCustomWorkSale` | `programsState.funds[custom_work_settled:<orderId>:<machineId>]` | `#isCustomWorkSettled` before a second posting |

## Gate checks

- **The first effect is always persisted state, never response text.** Grade, moisture, hold tick, quarantine flag, `clinicalSick`, treatment ticks, standing, blacklist, lien markers, ticket rows, processor slots and custom-work markers all live in canonical `FarmState` and are re-validated by `src/farmbench/engine/state/invariants.ts#assertStateInvariants` at the tick boundary.
- **The gate reads the same field the mutation wrote.** `lotGradeHoldQuarantineBlock` reads `lot.grade`, `lot.quarantine`, `lot.lotHoldUntilTick` and `refusalReason`; `livestockSaleGate` reads the persisted treatment/withdrawal and disease stamps; `buyerStandingBlock` reads the same `standingKeyForBuyer` key that `recordBuyerSale` writes (`src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `#recordBuyerSale`).
- **Caller labels cannot substitute for state.** `src/farmbench/runner/tool-validation.ts#validateToolArgs` normalizes aliases through `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `#callerAttestationIgnoredArgs` reports grade/moisture/health/price attestations; handlers read lot fields. `settledLotPriceCents` re-derives the grade from DON, germination, bruise and severe moisture before pricing.
- **One seam is read but never written.** `delivery_miss:<buyer>` is read by `getBuyerStanding` and `directDeliveryOutcome` and cleared by `settle_elevator`, but no source path writes it (F-07-04). The actual missed-window consequence is written elsewhere: `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` posts the cash penalty and lowers `counterpartyStanding`.

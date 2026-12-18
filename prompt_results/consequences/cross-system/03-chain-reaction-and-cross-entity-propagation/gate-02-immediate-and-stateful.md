# Gate 2 - Immediate and stateful

**Verdict: PASS**

**Evidence class:** source-verified.

The first effect of every trigger is a write to a persisted `FarmState` field, not a notice, projection or advisory. Each row names the writer and the field.

| Path | First persisted mutation | Writer (exact symbol) | Persisted state |
|---|---|---|---|
| Animal -> herd/cohort | Disease stamp + quarantine + prevalence on the herd; farm-level material episode | `livestock-disease.ts#advanceHerdDisease`; `livestock-movements.ts#appendMaterialVectorEpisode`; `livestock-tick.ts#advanceHerdForTick` | `state/foundation-seams.ts#HealthEpisodeState`, `state/herd-state.ts#HerdState.disease`, `quarantineUntilDay`, `withinHerdPrevalencePct`, `clinicalSick`, `tickMortalityDebt` |
| Herd -> buyer/processor | Head/value removal only after the gate; processor slot booking | `livestock-value.ts#removeHeadAndValue`; `livestock-processing.ts#withProcessorSlotBooking` | herd `head`/`valueCents`; processor slot ledger; sale lot provenance |
| Wet grain -> bin/dryer/buyer | `wetHoldingHours`/`wetHoldingLimitHours` stamped at harvest intake; moisture/grade on the lot | `drying.ts#withWetHoldingClockAtHarvest` (harvest completion); `storage-logistics.ts#advanceWetHoldingClocks`; `market-system.ts#createMarketSystem` | `state/storage-state.ts#InventoryLotState.wetHoldingHours`, `moisturePct`, `grade`, `storageQuality`, `coStoredMateRiskIndexes` |
| Broken machine -> missed window | Condition/engine hours; `outOfService` + `readyTick`; order pause | `machinery.ts#applyMachineWear`; `machinery-system.ts#createMachinerySystem`; `scheduler/work-orders.ts#pauseWorkOrder` | machine `condition`, `engineHours`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`; `WorkOrderState.status`, `pausedReason`, `priority` |
| Water -> soil -> crop | Burst stamp on the field; winterisation stamp; used ML; soil water | `water-rights.ts#applyBurstToField` (called from `settleFieldWeatherAndSoil`); `applyWinteriseCompletion`; `water-rights.ts` allocation write; `soil.ts#updateSoilWithFlux` | `FieldState.burstUntilDay`, `burstCostPosted`, `winterisedYearIndex/Day`; `WaterState.usedMl`; soil `waterMm` |
| Air/drift -> neighbour | Neighbour standing debit + complaint record; mirrored reputation | `community.ts#recordDriftComplaintAtMagnitude` -> `#recordNeighbourComplaint`; `reputation.ts#recordCommunityReputation` | `NeighbourState.standing`, `complaints`, `complaintRecords`; `reputation.counterparties['neighbour:<id>']` |
| Shared people -> capacity | Worker injury/illness; fatigue; accrued pay | `labor-system.ts#rollInjury`, `#rollWorkerIllness`; `labor.ts#updateWorkerDay` | `WorkerState.injury`, `illness`, `fatigue`, `payAccruedCents`; workers-comp claim rows |
| Storage/finance -> NAV | Uncovered amount to `accounts_payable`; nightly storage shrink posted to `losses`/`inventory` | `finance/obligations-night.ts#postUncoveredObligation`; `market-system.ts#postMarketRealizedLoss` | ledger postings; `finance.cashCents`; `accounts_payable` balance; lot `quantity`/`valueCents` |

The projected reads (`survivorsAfterDays`, `standstillStatus`, `preSaleStorageRiskView`, `communityTermsMultiplier`) are explicitly downstream of these writers; none is the first effect. A notice alone never satisfies this gate.

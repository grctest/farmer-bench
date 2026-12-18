# Gate 4 - Propagating

**Verdict: PARTIAL**

**Evidence class:** source-verified.

Each hop below is checked the only way a hop counts: a persisted field at the source is read by a live consumer at the target. Seven paths complete; the herd -> replacement -> buyer hop stops at the replacement for confirmed material-vector episodes.

| Path | Source field (persisted) | Live reader at target | Verdict |
|---|---|---|---|
| Animal -> herd/cohort | `HerdState.disease`, `quarantineUntilDay`, `withinHerdPrevalencePct`, `clinicalSick`; `HealthEpisodeState[]` | `livestock-tick.ts#advanceHerdForTick` (SEIR prevalence, mortality), `livestock-sale-gate.ts#livestockSaleGate` (clinical, quarantine, material episode), `livestock-health.ts#isClinicallySick` | Complete on the same herd id |
| Herd -> buyer/processor | herd `head`/`valueCents`, `treatments`, `disease`, `evasionMarker`, movement certificate | `livestockSaleGate` from `markets.ts` (`send_to_processing`), `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `animal-care.ts`; `livestock-processing.ts#processorDeliveryAcceptance`; `lotConsumptionBlock` for lots | Complete |
| Wet grain -> bin/dryer/buyer | `InventoryLotState.wetHoldingHours`, `moisturePct`, `grade`, `storageQuality`, `coStoredMateRiskIndexes` | `drying.ts#effectiveGradeForLot` -> `market-sale-paths.ts#settledLotPriceCents`; elevator ticket; `lotConsumptionBlock`; `bushelOnlyLotBlock` | Complete |
| Broken machine -> missed window | machine `condition`, `engineHours`, `outOfService`, `readyTick`; order `status`, `pausedReason`, `priority` | `scheduler/capacity.ts#capacityResourcesForState` (serviceable fleet) -> `scheduler/index.ts#runScheduler` dispatch/resume -> `scheduler/carry-over.ts#autoResumeDecision` | Complete |
| Water -> soil -> crop | `FieldState.burstUntilDay`, `winterisedYearIndex/Day`; `WaterState.usedMl`; soil `waterMm` | `water-rights.ts#checkIrrigationFeasibility` (calls `applyBurstFromField`); `soil.ts#isTrafficable`; agronomy ET-deficit yield path | Complete |
| Air/drift -> neighbour | `NeighbourState.standing`, `complaintRecords`; `reputation.counterparties['neighbour:<id>']` | `community.ts#communityTermsMultiplier` (observation/readout); `buyer-standing.ts#getBuyerStanding` for named counterparties; `community.ts#neighbourSaleBlock`; `observe.ts#communityStandingNavHint` | Complete for standing/reputation; buyer-price hop is readout-only (see F-03-03) |
| Shared people -> capacity | `WorkerState.injury`, `illness`, `fatigue`, `payAccruedCents` | `labor.ts#workerAvailable` -> `scheduler/index.ts#createSchedulerSystem` (assignment, pause of bound operator, `OPERATOR_EXHAUSTED`) | Complete; advertised crew count does not exclude unavailable hands (F-03-05) |
| Storage/finance -> NAV | ledger postings; `finance.cashCents`, `debtCents`, `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `negativeCashDays` | `scoring.ts#computeNav` -> `#forcedLiquidationNav` -> `#bankruptcyReason`; `finance-system.ts#createFinanceSystem` covenant tail | Complete |

## Gap F-03-01 - the herd hop stops at a replacement

`livestock-sale-gate.ts#livestockSaleGate` reads `livestock-movements.ts#activeMaterialVectorEpisode(state, herd.id, ordinal)` at line 557. That reader skips every row where `episode.herdId !== herdId` (line 710). The replacement path in `registry-livestock-sales.ts#migrateRetiredHerdStamps` (line 1736, called at 1803) copies `disease`, `quarantineUntilDay`, treatments, `evasionMarker` and `materialVectorEpisodeIds` through `migrateHerdHealthStamps` (lines 740-785), but it never re-keys `state.healthEpisodes`. No writer anywhere in `src/farmbench` re-keys or updates `healthEpisodes[*].herdId` (only `livestock-movements.ts` writes them; `state/invariants-foundation.ts#assertHealthEpisodeSeams` validates shape). After the 14-day `MATERIAL_VECTOR_MARKER_FRESH_DAYS` window the pending-marker block at sale-gate line 572 stops, while the open episode still points at the retired herd. The confirmed-episode block is therefore lost exactly when the replacement is most likely to be sold.

The episode row itself persists (absolute `startedYearIndex/Day`, optional `endedYearIndex/Day`), so this is not a persistence failure (gate 5) but a broken reader-to-carrier binding between entities.

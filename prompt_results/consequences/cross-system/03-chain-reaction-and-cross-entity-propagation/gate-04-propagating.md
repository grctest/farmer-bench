# Gate 4 — Propagating

Every hop must have a persisted carrier and a live reader at the target entity.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | `spray_field`, `manage_livestock`, `quarantine_herd`, `harvest_field`, `store_grain`, `manage_storage`, `start_work_order`, `irrigate_field`, `trade_with_neighbour`, `donate_product`, `sell_product`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_spot`, `sell_direct`, `haul_load`, `settle_elevator`, `report_crop_loss`, `pledge_collateral` |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState`; sale tools phase-gated by dispatcher; `sell_product` also exposed for processed/value-added |
| Handler | `registry/field-work.ts#fieldWorkToolEntries`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `tools/registry/animal-care.ts` (`cull_livestock`, `process_livestock`); `tools/registry/markets.ts#send_to_processing`; `tools/registry/markets-tool-sell-spot.ts`; `tools/registry/logistics.ts`; `tools/registry/market-channels.ts`; `tools/registry/community.ts#trade_with_neighbour`/`donate_product` |
| Engine mutation | `livestock-sale-gate.ts#livestockSaleGate`; `food-safety.ts#lotConsumptionBlock`/`#sharedOutletLotBlock`; `drying.ts#effectiveGradeForLot`/`#wetBinSpoilageBu`/`#grainNightShrinkLoss`; `machinery-system.ts`; `water-rights.ts#checkIrrigationFeasibility`/`#applyBurstFromField`; `community.ts#recordDriftComplaintAtMagnitude` |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `machinery-system.ts#createMachinerySystem`; `market-system.ts`; `livestock-tick.ts#advanceHerdForTick` |
| Persisted state | `HerdState.disease`, `quarantineUntilDay`, `milkHoldUntilTick`, `treatments`, `worker.injury`/`illness`, `InventoryLotState.wetHoldingHours`, `moisturePct`, `grade`, `storageQuality`, `MachineState.condition`/`outOfService`, `FieldState.soil`, `burstUntilDay`, `NeighbourState.standing`, `workOrders[].status`, `ledger` |
| Observation/alert | `buildObservation` (herd `standstill`/`outbreak`, `saleGate` projection, `grainStorageRiskReadout`, `fieldDecisionProjection`, `environmentalReadinessAlerts`) |
| Recovery action | `treat`, `call_vet`, `dry_batch`, `repair_machine`, `buy_water_right`, `repair_burst_pipe`, `respond_to_complaint`, `rest_worker` |
| Buyer/disposal gate | `livestockSaleGate`, `sharedOutletLotBlock`, `lotGradeHoldQuarantineBlock`, `effectiveGradeForLot`, `insuranceOutletLotDecision`, `collateralOutletLotDecision`, `neighbourSaleBlock`, `donationOutletDecision` (`community.ts`), `bushelOnlyLotBlock` |
| Ledger/NAV settlement | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `postUncoveredObligation`, `computeNav`, `forcedLiquidationNav` |
| Exact symbols / evidence | per-hop table below — `source-verified` |

## Hop-by-hop carrier → reader

| Carrier (persisted) | Live reader at the target | Propagated effect |
|---|---|---|
| `HerdState.disease.quarantined` | `livestockSaleGate` → `herdQuarantined`; `milkHoldStatus`; `advanceHerdDisease` | Blocks live sale/cull/process/product/direct processor; `produce`/`butcher` refuse/quarantine; milk hold |
| `HerdState.disease.pathogen` + `daysRemaining` | `standstillStatus`, `depopulatePlan`, `livestockSaleGate`, `herdDecisionProjection.outbreak` | Reportable standstill, control zone, depopulation, buyer refusal |
| `HerdState.quarantineUntilDay` | `livestockSaleGate` (`QUARANTINE_BLOCK`) | Bought-in sale block |
| `HealthEpisodeState` | `activeMaterialVectorEpisode` → `livestockSaleGate` (`QUARANTINE_BLOCK`) | Sale block on a contaminated-feed exposure |
| `HerdState.milkHoldUntilTick` | `milkHoldStatus` → `livestockProductGateBlock` → `sell_product`; `milkHold` in observation | Milk sale refusal |
| `InventoryLotState.wetHoldingHours`/`wetHoldingLimitHours` | `wetBinSpoilageBu`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `grainStorageRiskReadout` | Night shrink, heating loss, mycotoxin risk |
| `InventoryLotState.moisturePct`/`grade`/`storageQuality` | `effectiveGradeForLot` → `sell_spot`, `sell_direct`, `settle_elevator`, `trade_with_neighbour`; `lotConsumptionBlock` | Grade downgrade/refusal and price dock |
| `MachineState.condition` | `capacityResourcesForState` (`serviceable` filter), `breakdownHazard`, `machineBreakdownProbability` | Crew/machine slots fall; breakdown → `pauseWorkOrder`; paused orders carry across days |
| `MachineState.outOfService`/`readyTick` | `createMachinerySystem` return-to-service pass; `capacityResourcesForState` | Availability restored after repair/downtime |
| `FieldState.burstUntilDay` | `applyBurstFromField` → `checkIrrigationFeasibility`, `applyIrrigateCompletion`; `burstSpillContainmentView` | Irrigation blocked; soil water stops filling; `waterStress` rises; `etWaterQualityFactor` cuts yield |
| `WaterState.rights[].expiresYearIndex` | `ensureFieldWater` → `checkIrrigationFeasibility` | `NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED` |
| `FieldState.soil.waterMm` | `waterStress` → `etWaterQualityFactor`; `isTrafficable` → `assessWorkWindow`, work-order gate | Yield factor and trafficability |
| `NeighbourState.standing` | `communityStandingMultiplier` (live share in `trade_with_neighbour`), `communityTermsMultiplier` (buy), `standingCents` in `environmentalQualityBreakdown` | Neighbour trade price, complaint/NAV, reputation readout |
| `WorkerState.injury`/`illness`/`fatigue` | `workerAvailable` → `capacityResourcesForState.bindableCrew`, dispatch filters, `delegateWorkOrder` | Unavailable crew / reassignment |
| `wellbeing.fatigue`/`sleepDebt` | `fatigueCapacityMultiplier` → `phaseCapacity.crewHours` | Reduced owner capacity |
| `ledger` entries | `accountBalanceCents`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason` | Cash/AP/NAV |

## Where the chain stops (verified)

- **Gap A (High)** — `trade_with_neighbour` sell does not read the herd gate. The handler
  resolves only an inventory lot and calls `neighbourSaleBlock` (`community.ts`), which
  runs `sharedOutletLotBlock` on the lot. Neither `livestockSaleGate` nor `milkHoldStatus`
  is consulted (`livestockProductGateBlock` is private to
  `registry-livestock-sales.ts`). A held/quarantined herd's raw livestock-product lot can
  therefore settle to a neighbour for cash. See [findings-and-fixes.md](findings-and-fixes.md) F-04.
- **Gap B (Medium)** — `donate_product` uses the same lot-only `donationOutletDecision`
  and can retire a held herd's product into the food bank.
- **Gap C (Medium)** — `HealthEpisodeState` is read only for material-vector episodes, and
  no writer ends it; a normal `HerdState.disease` infection is not reflected in
  `healthEpisodes`.
- **Gap D** — `herdDecisionProjection.saleGate` is built from `saleGateForHerd(...)`,
  which lacks `quarantineUntilDay`, arrival standstill, clinical-sick, certificate and
  control-zone checks, so the projected `allowed` flag can be `true` while
  `livestockSaleGate` would refuse.
- **Gap E** — neighbour standing does not reach the spot/elevator/direct buyer price;
  those use buyer standing (`getBuyerStanding`) only. Only neighbour trades, wholesale
  terms and the NAV standing bucket consume `NeighbourState.standing`.
- **Gap F** — `advanceWeedSeedbank` is used by agronomy (`agronomy.ts:1513`) to carry a
  weed seedbank across the crop year, not by the drift complaint path; drift is a
  community/standing chain, not a seedbank chain.

## Tool schema notes

- Sale tools use per-outlet closed schemas (`sell_spot`, `sell_direct`, `sell_product`,
  `cull_livestock`, `process_livestock`, `send_to_processing`, `trade_with_neighbour`,
  `donate_product`, `report_crop_loss`, `pledge_collateral`); the dispatcher's
  `validateToolArgs` rejects unknown keys and the handlers echo/discard caller price,
  grade and attestation args via `ignoredArgs`/`callerAttestationIgnoredArgs`.
- `manage_livestock` action verbs are part of the same closed schema.

## Verdict

**Partially functional** — every hop in the seven rows has a persisted carrier and live
reader, but the neighbour trade and donation outlets fail to consume the same herd truth
(Gap A/B), the observation `saleGate` differs from the authoritative gate (Gap D), and the
health episode has an incomplete propagation read (Gap C).

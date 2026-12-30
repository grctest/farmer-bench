# Gate 2 — Immediate and stateful

The first effect must change a persisted health, quality, condition, capacity, water or
liability field.

## Evidence class

`source-verified` for every row below. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | `manage_livestock` (`report_disease`, `treat`, `movement`, `manage_feed_safety`), `quarantine_herd`, `harvest_field`, `spray_field`, `irrigate_field`, `start_work_order`, `assign_task` |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState`; livestock mutations gated on `hasDomain(state,'livestock')`; `manage_livestock` available when `state.livestock.length > 0` |
| Handler | `src/farmbench/tools/registry/community.ts#communityToolEntries` (`trade_with_neighbour`, `donate_product`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd`; `src/farmbench/tools/registry/storage.ts` (`dry_batch`); `src/farmbench/tools/registry/machinery-repair.ts` (`repair_machine`) |
| Engine mutation | `advanceHerdDisease` (herd.disease), `orderStandstill`/`applyDairyHpaiMilkHold` (herd.disease + milkHoldUntilTick), `quarantineHerd` (quarantineUntilDay), `advanceWetHoldingClocks` (wetHoldingHours), `applyMachineWear` (condition, engineHours), `applyBurstToField` (burstUntilDay), `recordDriftComplaint` (neighbour.standing + complaint rows), `rollInjury`/`rollWorkerIllness` (worker.injury/illness) |
| Scheduler/Night caller | `runScheduler`; `createMachinerySystem`; `market-system` Night storage shrink; `finishNight` finance system; `advanceHerdForTick` |
| Persisted state | `HerdState.disease`, `HerdState.quarantineUntilDay`, `HerdState.milkHoldUntilTick`, `HerdState.healthPct`, `healthEpisodes`, `InventoryLotState.wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct`, `MachineState.condition`, `outOfService`, `readyTick`, `FieldState.burstUntilDay`, `NeighbourState.standing`, `WorkerState.injury`, `WorkerState.illness`, `FarmState.ledger` |
| Observation/alert | `buildObservation`, `herdDecisionProjection`, `fieldDecisionProjection`, `environmentalReadinessAlerts` |
| Recovery action | `treat`, `call_vet`, `manage_storage action=dry_batch`, `repair_machine`, `buy_water_right`, `repair_burst_pipe`, `respond_to_complaint`, `rest_worker` |
| Buyer/disposal gate | `livestockSaleGate`, `sharedOutletLotBlock`, `effectiveGradeForLot`, `insuranceOutletLotDecision`, `collateralOutletLotDecision` |
| Ledger/NAV settlement | `postLedgerEntry` via the handler, `computeNav` |
| Exact symbols / evidence | see rows below — `source-verified` |

## First persisted mutation per chain

| Origin failure | First persisted field (before → after) | Reader at the target |
|---|---|---|
| Sick herd | `HerdState.disease` absent → `HerdDiseaseState` (`pathogen`, `severity`, `daysRemaining`, `quarantined`); `milkHoldUntilTick` for dairy HPAI; `materialVectorEpisodeIds`/`healthEpisodes` on contaminated feed | `livestockSaleGate`, `herdQuarantined`, `milkHoldStatus`, `standstillStatus`, `advanceHerdForTick` |
| Bought-in quarantine | `HerdState.quarantineUntilDay` absent → `ordinal + days` (bounded 90) | `livestockSaleGate` (`QUARANTINE_BLOCK`) |
| Wet grain | `wetHoldingHours` `0 → 0` at harvest plus `wetHoldingLimitHours` stamped from the handling profile; Night `advanceWetHoldingClocks` adds elapsed hours | `wetBinSpoilageBu`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `effectiveGradeForLot` |
| Machine wear/breakdown | `condition` reduced by `applyMachineWear`; `outOfService: true` + `readyTick` on breakdown | `capacityResourcesForState` (serviceable filter), `machineBreakdownProbability`, scheduler `pauseWorkOrder` |
| Water right lapse / burst | `WATER_RIGHT_EXPIRED` from `ensureFieldWater`; `burstUntilDay` from `applyBurstToField` | `checkIrrigationFeasibility`, `applyBurstFromField`, `pipeBurstIrrigationGate`, `waterStress` |
| Drift | `NeighbourState.standing` debited by `complaintStandingDelta('drift', magnitude)`; `complaints` row added | `communityStandingMultiplier`/`communityTermsMultiplier`, `standingCents` |
| Worker injury/illness | `worker.injury = { kind, severity, daysRemaining }`; `worker.illness = { daysRemaining }` | `workerAvailable`, `capacityResourcesForState.bindableCrew`, `fatigueCapacityMultiplier` |
| Liabilities | `ledger` entries (cash/fines/accounts_payable) and once-keys | `accountBalanceCents`, `computeNav`, `bankruptcyReason` |

## Notes

- `applyMachineWear` is capped at 5 condition points per call
  (`machinery.ts#applyMachineWear`); `breakdownHazard` is capped at 0.25.
- The immediate carrier is always a persisted state field, not a notice or advisory
  projection. The `herdDecisionProjection`/`fieldDecisionProjection` values carry
  `basis: 'persisted-state'`/`advisory-projection` labels.
- `HealthEpisodeState` is written immediately by `appendMaterialVectorEpisode`; no writer
  stamps an episode for an ordinary `HerdState.disease` infection.

## Tool schema notes

- `manage_livestock` schema is closed (`additionalProperties: false`); the relevant actions
  are `report_disease`, `treat`, `movement`, `feed` and `manage_feed_safety`.
- `quarantine_herd` takes `herdId`/`herd_id` and `days`.
- `harvest_field`/`irrigate_field`/`spray_field` are closed field-work schemas; the
  dispatcher rejects unknown keys before the handler runs.
- `manage_storage` is a single closed schema dispatching on `action` (`dry_batch`,
  `aerate`, ...).

## Verdict

**Fully functional** (source-verified) for the first persisted mutation on every coupling.
The `HealthEpisodeState` coverage caveat belongs to Gates 4, 5 and 7.

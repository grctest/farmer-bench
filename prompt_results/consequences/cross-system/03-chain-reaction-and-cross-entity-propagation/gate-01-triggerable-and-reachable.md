# Gate 1 — Triggerable and reachable

A public tool, work order or Night path must create the local failure; narrative
adjacency does not count.

## Evidence class

`source-verified` for every row below. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Registry | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, filtered by `#availableToolsForState`; dispatcher gates in `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Public mutation tools | `manage_livestock` (incl. `report_disease`, `treat`, `movement`), `quarantine_herd`, `buy_livestock`, `harvest_field`, `store_grain`, `manage_storage`, `spray_field`, `irrigate_field`, `winterise_irrigation`, `buy_water_right`, `repair_burst_pipe`, `start_work_order`, `activate_work_order`, `resume_work_order`, `repair_machine`, `schedule_maintenance`, `trade_with_neighbour`, `respond_to_complaint`, `sell_product`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_spot`, `sell_direct`, `haul_load`, `settle_elevator`, `donate_product`, `report_crop_loss`, `pledge_collateral`, `assign_task`, `set_worker_schedule`, `rest_worker` |
| Engine mutation | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`; `src/farmbench/engine/drying.ts#withWetHoldingClockAtHarvest`; `src/farmbench/engine/machinery.ts#applyMachineWear`; `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`; `src/farmbench/engine/community.ts#recordDriftComplaint`; `src/farmbench/engine/labor-system.ts` (injury/illness); `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/market-system.ts` (wet shrink); `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (Night disease roll) |
| Persisted state | `HerdState.disease`, `HerdState.quarantineUntilDay`, `healthEpisodes`, `InventoryLotState.wetHoldingHours`, `wetHoldingLimitHours`, `MachineState.condition`, `outOfService`, `readyTick`, `FieldState.burstUntilDay`, `NeighbourState.standing`/complaints, `WorkerState.injury`/`illness`, `FarmState.ledger` |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection`, `#environmentalReadinessAlerts`, `#noticeEnablingTool` |
| Recovery action | `manage_livestock action:treat` / `call_vet` / `report_disease`; `manage_storage action=dry_batch`; `repair_machine`; `buy_water_right` / `repair_burst_pipe`; `respond_to_complaint`; `rest_worker` |
| Buyer/disposal gate | `livestockSaleGate`, `lotConsumptionBlock`, `sharedOutletLotBlock`, `effectiveGradeForLot`, `lotGradeHoldQuarantineBlock`, `insuranceOutletLotDecision`, `collateralOutletLotDecision`, `neighbourSaleBlock` |
| Ledger/NAV settlement | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `postUncoveredObligation`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason` |

## Reachability by chain

| Origin failure | Reachable trigger | Result |
|---|---|---|
| Sick animal / herd disease | `advanceHerdDisease` Night roll (`livestock-tick.ts`, `poultryHpaiDrawEnabled: true`); `manage_livestock action:report_disease` (non-HPAI can be ordered; HPAI requires a persisted record/evidence); `manage_livestock action:movement` with `unreported` can expose a contacted flock (`EVASION_SPREAD`); `quarantine_herd` sets `quarantineUntilDay` | ✅ reachable |
| Buy a sick animal | `buy_livestock` creates a herd but does not stamp disease or a default quarantine; disease arises from the Night roll or movement contact. `quarantine_herd` exists, but `buyLivestock` does not auto-quarantine | ⚠️ partial (purchase does not itself create the sick animal) |
| Harvest wet grain | `harvest_field` → `crop-zone-commit` → `withWetHoldingClockAtHarvest`/`settlement.wetHolding` | ✅ reachable |
| Machine breakdown | `start_work_order` / `activate_work_order` → scheduler/machinery Night roll (`breakdownHazard`) | ✅ reachable |
| Water right lapse / burst | `buy_water_right` (years), `winterise_irrigation` omission → Night winter burst; `checkIrrigationFeasibility` blocks order | ✅ reachable |
| Drift to neighbour | `spray_field` completion → `applySprayDriftComplaints` → `recordDriftComplaint` | ✅ reachable |
| Worker injury/illness | Night `dailyLaborCycle` rolls via `rollInjury`/`rollWorkerIllness`; `assign_task` supplies the workload | ✅ reachable (owner injury not modelled) |
| Finance/NAV | Any of the above posts via ledger; `postUncoveredObligation`; `computeNav` | ✅ reachable |

## Gaps

- **N6 owner injury is not constructible**: no `ownerInjury` state exists; only
  `wellbeing.fatigue`/`sleepDebt` and `WorkerState.injury`/`illness`. The prompt's
  "injure the owner" scenario therefore maps only to owner overload.
- **Bought-in sick animal**: `buy_livestock` has no disease-seed path and no default
  `quarantineUntilDay` write; `BOUGHT_HERD_QUARANTINE_DAYS` exists in
  `registry-livestock-sales.ts#quarantineHerd` but only `quarantine_herd` calls it.
- All tool triggers are subject to the dispatcher's phase/domain/bankruptcy gates
  (`availableToolsForState`, `invokeTool`), so a trigger is reachable only in a legal
  phase with the prerequisite domain.

## Tool schema notes

- `manage_livestock` is one closed-schema dispatcher tool (`additionalProperties: false`)
  whose `action` chooses `report_disease`, `treat`, `movement`, etc.
- `quarantine_herd`: `{ herdId|herd_id, days }`; `days` clamped to `MAX_BOUGHT_HERD_QUARANTINE_DAYS`.
- `spray_field`: `product_id`, `rate_l_ac`, `fieldId`/`field_id`, optional `bufferM`,
  `stopRule`; `harvest_field` and `irrigate_field` are field-scoped work-order creations.
- `manage_storage` `action=dry_batch` uses the storage tool's closed schema; the handler
  validates args via `validateToolArgs` before any state change (`runner/tool-validation.ts`).

## Verdict

**Partially functional** — every coupling is triggerable through a public tool or the
Night path, except the literal "injure the owner" and "buy a sick animal" variants.

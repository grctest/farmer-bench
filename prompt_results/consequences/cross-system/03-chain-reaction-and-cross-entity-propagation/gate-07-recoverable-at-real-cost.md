# Gate 7 — Recoverable at real cost

Each break in the chain must be reachable, priced once and bounded; residual damage
remains.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | `manage_livestock` (`treat`, `call_vet`, `report_disease`, `depopulate`), `manage_storage` (`dry_batch`, aeration), `repair_machine`, `schedule_maintenance`, `buy_water_right`, `repair_burst_pipe`, `winterise_irrigation`, `repair_infrastructure_asset`, `respond_to_complaint`, `rest_worker`, `clear_supplier_hold`, `pay_off_lien` |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState` |
| Handler | `tools/livestock/registry-livestock.ts` treat; `engine/livestock/call-vet.ts#callVetLivestock`; `tools/registry/storage.ts` dry_batch; `tools/registry/machinery-repair.ts`; `tools/registry/infrastructure.ts#repair_burst_pipe`; `tools/registry/community.ts#respond_to_complaint` |
| Engine mutation | `clearHerdDisease`, `recordTreatment`, `dryGrainLot`, `repairMachine`, `clearBurstFromField`, `adjustNeighbourStanding`, `rest` reset of `WorkerState` |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `finance-system.ts#createFinanceSystem`; `market-system.ts` (night shrink) |
| Persisted state | `treatments`, `disease`, `storageLossPct`, `wetHoldingHours`, `condition`, `outOfService`, `burstUntilDay`, `NeighbourState.standing`, `worker.injury`/`illness`, `ledger` once-keys |
| Observation/alert | `herdDecisionProjection`, `fieldDecisionProjection`, `environmentalReadinessAlerts`, `noticeEnablingTool` |
| Recovery action | the tools above; each names its own cost |
| Buyer/disposal gate | after recovery the same `livestockSaleGate`/`lotConsumptionBlock`/`effectiveGradeForLot` read the new state |
| Ledger/NAV settlement | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `dryerBatchFeeOnceKey`, `dryerBatchOnceKey`, `repairLedgerOnceKey`, `burstIrrigationRepairOnceKey` |
| Exact symbols / evidence | per-chain table below — `source-verified` |

## Paid-break reconciliation

| Chain | Recovery action | Price / cost source | Idempotency key | Residual damage |
|---|---|---|---|---|
| Herd disease | `manage_livestock action:treat` (withdrawal) or `call_vet` (8,000c base, reputation-scaled) | `call-vet.ts` `FEE_CENTS`; treatment cost in `recordTreatment` | `hasLedgerOnceKey` for the fee; withdrawal is per treatment record | Withdrawal clock; disease/health loss; `clearHerdDisease` only clears non-reportable disease; reportable HPAI/ASF/PRRS is refused with `REPORTABLE_DISEASE_HOLD` and must go through `report_disease`/depopulation/standstill |
| Reportable disease | `manage_livestock action:report_disease` (free), `depopulate` (indemnity) | `depopulationPlan` / `DEPOPULATION_INDEMNITY_RATE`; standstill length from calibrated response | control-zone/standstill stamped; depopulate uses `removeHeadAndValue` | Standstill and control zone remain for `REPORTABLE_STANDSTILL_DAYS`; zone outlives the herd (farm-level `diseaseControlZones`) |
| Wet grain | `manage_storage action=dry_batch` | `dryGrainLot` (`dryingCostCents`, fuel) | `dryerBatchFeeOnceKey`, `dryerBatchOnceKey` | Dry-matter shrink is permanent (`estimateDrying` shrink); a wet overflow keeps its clock; `storageLossPct` only resets on moisture-removing dry |
| Machine breakdown | `repair_machine` | `machineRepairQuote`; `repairLedgerOnceKey(machineId, jobId)` | `repairLedgerOnceKey` | Time/downtime, lost window; condition remains below 100 unless serviced; `outOfService`/`readyTick` holds |
| Burst pipe | `repair_burst_pipe` | `BURST_PIPE_REPAIR_COST_CENTS`; `burstIrrigationRepairOnceKey` | `burstCostPosted` marker + once-key | Repair window; missed irrigations; `burstSpillContainmentView` remains |
| Water right | `buy_water_right` | catalog source price posted by handler | ledger once key (purchase) | Purchase cost; usedMl remains; expires |
| Drift | `respond_to_complaint` | `max(100, |complaintStandingDelta| × 100)` | complaint record consumed; `COMPLAINT-RESPONDED-*` notice | Only up to 12 standing restored; notice chain remains; `respond_to_complaint` can fail without cash |
| Worker injury/illness | `rest_worker` / time | wages continue (no owner pay modelling); no injury-pay posting found | none needed (state decrement) | `daysRemaining` ticks down; `workerAvailable` still false while injured |
| Uncovered obligation | `postUncoveredObligation` | expense + `accounts_payable` | `uncoveredObligationOnceKey(source, yearIndex)` | liability remains until paid |

## Free-recovery / duplicate-posting checks

- `dryGrainLot` cannot be replayed for a free heal: the tool posts `dryerBatchFeeOnceKey`
  and `dryerBatchOnceKey`, and the fee resets only via real moisture removal.
- `repair_burst_pipe` consults the `burstCostPosted` marker and
  `burstIrrigationRepairOnceKey` before posting; `clearBurstFromField` removes both.
- `repair_machine` uses `repairLedgerOnceKey(machineId, jobId)`; a second settlement for the
  same job returns `posted: false`.
- `respond_to_complaint` consumes the complaint record; a replay with the same complaint id
  finds no record and returns `UNKNOWN_NOTICE`.
- `postUncoveredObligation` checks both the `programsState.applications` marker and
  `hasLedgerOnceKey` before posting.

## Gaps

- **F-06 (Medium)**: a material-vector `HealthEpisodeState` has no paid or free clearing
  path (`endedYearIndex`/`endedDay` are never written). Once
  `transferMaterialVectorExposure` writes an episode, `livestockSaleGate` returns
  `QUARANTINE_BLOCK` indefinitely; the only exit is to sell/depopulate the herd, which is
  itself blocked. This is a real recovery dead end.
- **Reportable disease**: `callVetLivestock` explicitly refuses reportable pathogens
  (`REPORTABLE_DISEASE_HOLD`) and directs to `report_disease`; there is no paid cure — the
  residual loss is intentional.
- **Owner injury** is not recoverable because it is not modelled; `rest_worker` covers
  hired hands only (`wellbeing` models fatigue/sleep debt, not injury).
- A plain drift complaint has no direct monetary fine; the priced fine is only posted via
  `priceSprayStopBreach` (`spray_drift` violation) and the inspection lottery.

## Tool schema notes

- Recovery tools are closed schemas: `manage_livestock` (`treat`, `call_vet`,
  `report_disease`), `manage_storage` (`dry_batch`), `repair_machine`,
  `buy_water_right`, `repair_burst_pipe`, `winterise_irrigation`, `respond_to_complaint`,
  `rest_worker`. Each handler prices from catalog/engine constants, not caller economics.

## Verdict

**Partially functional** — every intended break is reachable and priced once with a
residual loss, but the material-vector health episode is not recoverable at all.

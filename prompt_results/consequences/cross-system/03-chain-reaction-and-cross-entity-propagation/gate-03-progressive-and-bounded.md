# Gate 3 — Progressive and bounded

Repeated exposure must compound loss under published clamps; neither an unbounded
snowball nor an instant reset is allowed.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | `manage_livestock` (`feed`, `treat`), `manage_storage` (`dry_batch`, aeration), `manage_work_orders`/scheduler resume, `spray_field`, `irrigate_field`, `assign_task`/`set_worker_schedule` |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState` |
| Handler | `registry-livestock.ts` feed handler; `registry/storage.ts` `dry_batch`; `registry/scheduler.ts` `resume_work_order`; `registry/field-work.ts` `spray_field` |
| Engine mutation | `advanceHerdDisease`, `withinHerdContactFactor`, `grainNightShrinkLoss`, `wetBinSpoilageBu`, `mycotoxinRiskIndex`, `applyMachineWear`, `breakdownHazard`, `machineBreakdownProbability`, `fatigueCapacityMultiplier`, `driftComplaintRisk`, `clampComplaintMagnitude` |
| Scheduler/Night caller | `createMachinerySystem`, `market-system` Night shrink, `livestock-tick.ts` Night disease roll, `labor-system.ts` Night labour cycle, `scheduler/index.ts#runScheduler` |
| Persisted state | `HerdState.disease.withinHerdPrevalencePct`, `daysRemaining`, `InventoryLotState.wetHoldingHours`/`storageLossPct`, `MachineState.condition`, `FieldState.burstUntilDay`, `NeighbourState.standing`, `WorkerState.fatigue`/`injury`, `wellbeing.fatigue`/`sleepDebt` |
| Observation/alert | `WET_HOLDING_LIMIT`, `SILO_HEATING`, `HERD_PREVALENCE`, `DUE_SERVICE`, `WORKER_INJURY`, `SPRAY_DRIFT_COMPLAINT` |
| Recovery action | `dry_batch`, `repair_machine`, `treat`, `respond_to_complaint`, `rest_worker` |
| Buyer/disposal gate | `effectiveGradeForLot`, `livestockSaleGate`, `sharedOutletLotBlock` |
| Ledger/NAV settlement | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `computeNav` |
| Exact symbols / evidence | see table below — `source-verified` |

## Published bounds

| Chain | Compounding mechanism | Bound (source-verified) |
|---|---|---|
| Disease within herd | `withinHerdIncidencePct` raises `withinHerdPrevalencePct` nightly, then decay `max(0.1, prev*0.1)`; recovery on `daysRemaining <= 0` | prevalence `0..100` (`boundedPrevalencePct`), contact factor `≤ 2` (`WITHIN_HERD_CONTACT_CAP`), quarantine/treatment halves spread (`WITHIN_HERD_QUARANTINE_FACTOR 0.5`), `WITHIN_HERD_RECOVERY_DECAY 0.1`; mortality contribution `≤ 0.001`/night (`withinHerdMortality`) and density mortality `≤ 0.0002` |
| Wet grain | Wet hours accumulate around the clock; Night settles `min(24, hours)` at `WET_BIN_SPOILAGE_RATE_PER_HOUR = 0.001` per lot; `storage_sensitive` × `1.25`; `siloHeatingLossBu` adds `SILO_HEATING_LOSS_RATE_PER_DAY` | `wetBinSpoilageBu` rejects rates `>1`, caps per-night hours at 24, integer-safe; `AERATION_MAX_AIRFLOW_HOURS_PER_CALL 24`, `AERATION_MAX_FAN_HOURS_PER_DAY 24`; `storageLossPct` clamped `[0,0.95]`; mycotoxin index `0..100` |
| Machine wear | `applyMachineWear` adds `hours × wearFactor × 0.1` with weather/overload multipliers; breakdown probability rises as condition falls | wear per call `≤ 5`, `breakdownHazard ≤ 0.25`, `machineBreakdownProbability ≤ 0.6`; grounded below `GROUNDED_CONDITION`; overdue bump cap `OVERDUE_BUMP_CAP 7`; auto-cancel `21` days |
| Water | Drought reduces capacity; burst disables until repair; annual right use accumulates | `droughtSeverity` clamped 0..1 (per `droughtSeverityForState`); `remainingMl` clamped `≥ 0.001`; `burstUntilDay` is an absolute deadline; a right expires on `expiresYearIndex` |
| Drift | Each complaint docks standing (12 baseline magnitude) and each further spray can file another | `driftComplaintRisk ≤ 0.9`; `clampComplaintMagnitude`; `clampStanding` clamps `0..100`; `SPRAY_DRIFT_RISK_TOLERANCE 0.25`; `driftBufferMitigationFactor` caps buffer benefit at 50% |
| Owner overload | Worked hours raise `fatigue`/`sleepDebt`; fatigue scales owner crew hours | `FATIGUE_CAPACITY_MULTIPLIER_MIN 0.5`, `MAX 1`; `CAPACITY_SLIP_RISK_CAP 0.25`; `CAPACITY_SLEEP_DEBT_CAP 100`; `workerAvailable` requires `fatigue < 90` |
| Material-vector episode | `materialVectorEpisodeIds` bounded list; `healthEpisodes` bounded list | `MATERIAL_VECTOR_MARKER_CAP 8`, `FOUNDATION_BOUNDS.maxHealthEpisodes 64`, freshness window `14` days — **but an episode once written is never ended**, so it is bounded in count but not in time |
| Finance | Uncovered obligations and fines booked once; interest accrues | `postUncoveredObligation` one key per source/crop year; `postOnceKeyedLedgerEntry`; bankruptcy at 3 insolvent days / 5 negative-cash days |

## Notes

- No chain resets instantly: disease clears only through `daysRemaining`/`clearHerdDisease`,
  wet grain only via `dryGrainLot` moisture removal, machine damage only via a paid
  repair, and burst only via `repair_burst_pipe` clearing the stamp.
- The one non-time-bounded element is a written `HealthEpisodeState`: see
  [findings-and-fixes.md](findings-and-fixes.md) F-06.

## Tool schema notes

- `manage_livestock` (`feed`), `manage_storage` (`dry_batch`, `aerate`), `spray_field`,
  `irrigate_field`, `assign_task` and `set_worker_schedule` all use closed schemas
  validated by `validateToolArgs`; nullable/optional numeric inputs are bounded by the
  handlers and published constants listed above.
- Caller-supplied rates/prices that are not modelled are echoed in `ignoredArgs` rather
  than accepted.

## Verdict

**Fully functional** for every published clamp; **Partially functional** as a whole
because the material-vector episode has no time-based exit.

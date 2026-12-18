# Stage 8: Winter lay-up and cold start

**Stage verdict: Partially functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine`, `winterise_irrigation`, `repair_burst_pipe`, `get_water_status` each registered once |
| Reachable | PARTIAL | lay-up needs a covered shed/cash but not a delivered installed pivot (PV-03) |
| Executed | PASS | `lay_up_machine` posts 8,500¢; Night `applyMachineLayUp` runs; `winterise_irrigation` stamps field |
| Effective | PARTIAL | lay-up protects machine condition; only the separate field winterisation stands down burst (PV-03, PV-07) |
| Observable and recoverable | PASS | deadline day 280, `winterisationStatus`, `BURST_PIPE`, `NO_COVERED_STORAGE`/`SHED_FAILED`, `PIPE_BURST_ACTIVE`→`repair_burst_pipe` |
| Settled and durable | PASS | once-keyed lay-up and burst ledger postings; year-stamped lay-up/winterised fields |
| Repeatable and economical | NOT VERIFIED | no fixed-seed freeze/deadline run executed |

## Complete trace

- **Public tool/action and schema.** `lay_up_machine {machineId, structureId?, dry_run?}` (machinery, phase M/A/E) with explicit `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `ALREADY_LAID_UP`, `PREVIEW_ONLY` codes; `winterise_irrigation {fieldId, machineId?, operatorId?}` (field_work); `repair_burst_pipe {fieldId}` (operations); `get_water_status`/infrastructure status expose winterisation.
- **Registration/availability.** `layUpToolEntry` is in `machineryToolEntries` (once), provider-visible (prior COMMON-08 resolved). `winterise_irrigation` in `fieldWorkToolEntries` (once). `repair_burst_pipe` in `infrastructureToolEntries` (once).
- **Handler/mutation.** `lay_up_machine` validates shed/cash/busy/catalog and posts one `repairs`/`cash` 8,500¢ line (`MACHINE_LAY_UP_COST_CENTS`), stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`. `winterise_irrigation` posts one `utilities`/`cash` 6,000¢ line (`WINTERISATION_COST_CENTS`) and stamps `field.winterisedYearIndex`/`winterisedDay` via `applyWinteriseCompletion`. `repair_burst_pipe` posts 65,000¢ once and clears the stamp.
- **Scheduler/Night caller.** `machinery-system.ts#createMachinerySystem` calls `applyMachineLayUp` unconditionally at Night (`automatic=true`) in freezing season when a covered shed exists, charges 8,500¢ per machine and emits `MACHINE_LAY_UP_NOTICE`; `applyMachineColdExposure` charges up to 8%/night for at most 6 nights/year unless laid up. The burst is stamped by `agronomy-field-weather.ts#settleFieldWeatherAndSoil` → `winterisationStatus`/`burstPipeOutcome` and posted by `agronomy-charges.ts#settleAgronomyCharges` with `burstIrrigationRepairOnceKey`.
- **Persisted state/invariants.** `machine.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldExposureCount`, `lastColdExposureDay`; `field.winterisedYearIndex`, `winterisedDay`, `burstUntilDay`, `burstCostPosted`; ledger entries and `notice[]`. Invariants bound years/days and field stamps.
- **Observation/alert.** `observe-alerts.ts` (~1290) publishes the day-280 winterisation alert naming `winterise_irrigation`; `get_water_status` publishes `winterisationStatus`, `burstRepairCostCents`, enabling tool. `get_machinery_status` publishes `laidUp`, `layUpDay`, `coldStartRiskPct`, `winterDiesel`, `coldExposureApplicable`.
- **Ledger/NAV settlement.** Lay-up 8,500¢, field winterisation 6,000¢ and burst repair 65,000¢ post through the single ledger with once-keys; no NAV mint.

## Entity-specific checks

- `coldStartFailureRisk(winterDiesel, freezing)` = 0.25 (`COLD_START_UPSET_PCT`) with summer fuel in a freeze, 0 with winter diesel; `machineColdExposureLossPct` ≤8%/night, capped at 6 exposures/year; all consume persisted stamps.
- `applyMachineLayUp` is invoked by the machinery system at Night (`machinery-system.ts` ~676–678) and a missed winterisation bursts as a real state consequence (`PIPE_BURST_ACTIVE` blocks irrigation until `repair_burst_pipe`).
- Deadline is observable before it closes (`WINTERISATION_DEADLINE_DAY=280`, `winterisationStatus`, status tools, notices).
- **PV-03:** neither `lay_up_machine` nor the automatic Night lay-up checks `machineDelivered`/`installedFieldId`, so an undelivered pivot can be charged 8,500¢ and take cold exposure; lay-up does not stamp `field.winterisedYearIndex`, so it does not stand down the burst. Fixed-installation pivots being stored in a shed is also a conceptual mismatch.
- **PV-07:** `winterise_irrigation` force-completes its work order in the handler when no machine/operator is supplied.

## Findings

- PV-03 (Medium), PV-07 (Low) — see `findings-and-fixes.md`. No Critical/High finding at this stage.

Back to the [pack index](README.md).

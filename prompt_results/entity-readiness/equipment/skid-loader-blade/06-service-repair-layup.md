# Stage 6 — Service, repair and lay-up

**Stage verdict: Fully functional (source-verified).** The 100 h / 500 km
service clock, dealer/yard repair pricing, parts delay, cold-start risk and the
lay-up seam all read/write the blade's own record. No runtime probe was
performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

The 100 engine-hour / 500 km service clock, `repairQuoteCents`, parts delays,
`coldStartFailureRisk` and `lay_up_machine` / `applyMachineLayUp` operate on the
blade's own condition and hours.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| 100 h service interval | pass | source-verified | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService`; `machineServiceOverdue` |
| 500 km service interval | pass | source-verified | `MACHINE_SERVICE_DISTANCE_KM = 500`; `odometerKm` accumulates for the bound/working machine (`applyMachineOdometer`, called every phase) |
| Service tool gated on the clock | pass | source-verified | `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts`, phase `E`) returns `SERVICE_NOT_DUE` when neither clock is due; otherwise stamps `maintenanceScheduled` |
| Night service settles once | pass | source-verified | `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts`) charges `machineMaintenanceCostCents` (max of dealer quote and NAV gain), resets `lastServiceEngineHours` and `odometerKm`, restores condition, posts one `repairs`/`cash` entry; insufficient cash → `MAINTENANCE_DEFERRED` |
| Repair quote | pass | source-verified | `repairQuoteCents(resaleValueCents, gain, express)` = `round(resale × gain/100)`, ×1.5 for express; `dealerRepairQuoteCents` prices on carrying value; `machineMaintenanceCostCents` floors at the NAV gain |
| Parts delay / downtime | pass | source-verified | `repairPartsDelayDays` (0 in stock, 2, 5 peak); `repairDowntimeDays`; `repair_machine` returns `readyTick`, `repairTimeDays`, `partsStatus` and sets `outOfService` |
| Repair gate | pass | source-verified | `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts`) refuses a pending repair (`REPAIR_ALREADY_PENDING`), full condition (`MACHINE_AT_FULL_CONDITION`), invalid vendor/worker (`NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`) |
| Cold-start risk | pass | source-verified | `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 for summer diesel in freezing weather; the blade is minted `winterDiesel: false` |
| Cold-start gate | pass | source-verified | `machineCapabilityVerdict` returns `COLD_START_REFUSED` with `enablingTool: 'refuel'` for a summer-diesel machine in a freezing window; `get_machinery_status` publishes `coldStartRiskPct`; observation raises `machine:cold_start:*` at ≥25% |
| Cold exposure loss | pass | source-verified | `machineColdExposureLossPct` (up to 8 pct) applied by `applyMachineColdExposure` on Night; capped at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; a laid-up machine is exempt |
| Lay-up tool exposed | pass | source-verified | `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, order 72.8, phase M/A/E) is provider-visible (`exportToolSchemas` lists it); `unlay_machine` (72.85) and `draw_machine_from_layup` exist |
| Lay-up requires real cover | pass | source-verified | `coveredShedForLayUp` → `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`; already stored → `ALREADY_LAID_UP`; busy → `MACHINE_BUSY`; dry run → `PREVIEW_ONLY` |
| Lay-up cost once | pass | source-verified | `MACHINE_LAY_UP_COST_CENTS = 8500`; one `repairs`/`cash` entry and one notice; stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay` |
| Lay-up gate on work | pass | source-verified | `machineLaidUpForYear` blocks `machineCapabilityVerdict` (`MACHINE_LAID_UP`, `unlay_machine`) and `resolveFleetBinding`; Night `applyMachineLayUp` auto-lays-up idle machines in freezing season when a shed has room; observation raises `machine:laid_up` |
| Layout survives sale of a shed | pass | source-verified | `assertStructureReferences` in `src/farmbench/engine/state/invariants.ts` rejects a `layUpStructureId` that no longer exists |

## End-to-end trace

- **Exposed** — `repair_machine` (order 46), `schedule_maintenance` (47),
  `lay_up_machine` (72.8), `unlay_machine` (72.85), `get_machinery_status`.
- **Reachable** — every machine in `state.machinery.machines` is eligible; the
  blade is T1 (no tier gate), minted with `winterExposureEligible: true` and a
  70 L summer-diesel tank.
- **Executed** — `repair_machine` posts cash and sets `outOfService`/`readyTick`;
  the Night `applyMachineColdExposure` and `runScheduledMaintenance` do the
  recurring settlement; `lay_up_machine` posts 8,500¢ and stamps the seam.
- **Effective** — condition restored (repair), service clock reset (service),
  no cold-soak (lay-up), condition loss from cold (exposed), all of which move
  resale and NAV.
- **Observable** — `get_machinery_status` (`hoursUntilService`, `dueInKm`,
  `coldStartRiskPct`, `laidUp`, `readyTick`, `partsStatus`);
  `observation.infrastructure.machines`; alerts `machine:condition_service`,
  `machine:cold_start`, `machine:laid_up`; deadlines `shop:due_service`.
- **Settled and durable** — repair/service/lay-up entries post once per call and
  stamp the machine; the invariants check machine ids and non-negative money.
- **Repeatable** — after `unlay_machine`, the blade can be laid up again next
  season (`layUpThroughYearIndex` covers the following spring); service can be
  repeated every 100 h.

## Notes

- The 500 km distance clock is practically unreachable for a construct-only
  blade (switch trips add only 4 km each); the 100 h clock is the live driver.
- No runtime probe was performed.

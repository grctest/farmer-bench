# Stage 6 — Service, repair and lay-up

Question: do the 100 engine-hour / 500 km service clock, `repairQuoteCents`,
parts delays, `coldStartFailureRisk` and `lay_up_machine` / `applyMachineLayUp`
operate on `skid_loader_forks`'s own condition and hours?

## Verdict gate

**Fully functional** (source-verified), with the phantom-tank caveat from stage
5. No runtime probe.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Service clock (hours) | `MACHINE_SERVICE_INTERVAL_HOURS = 100`; `machineHoursUntilService = max(0, 100 - (engineHours - lastServiceEngineHours))`; `machineServiceOverdue` true at 0 or odometer ≥ 500 | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#MACHINE_SERVICE_DISTANCE_KM` | source-verified |
| Odometer | `applyMachineOdometer` runs unconditionally on every phase in every ruleset (confirmed in `createMachinerySystem` outside ruleset conditional) | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | source-verified |
| Service gate | Overdue service refuses binding/activation: `DUE_SERVICE` with `enablingTool: 'schedule_maintenance'`; `schedule_maintenance` tool exists (phase `M/A/E`) | `machinery-configure.ts#resolveFleetBinding`; `machinery.ts` (`name: 'schedule_maintenance'`) | source-verified |
| Maintenance cost | `machineMaintenanceCostCents` = max(dealer quote for 100-condition gain, NAV uplift) so servicing cannot mint NAV | `machinery.ts#machineMaintenanceCostCents`, `#machineMaintenanceCostCents` | source-verified |
| Repair quote | `repairQuoteCents(resale, gain, express)` = base `resale*gain/100` ×1.5 if express; dealer quote against resale basis; `machineRepairQuote` combines parts + labour + days + vendor + resume ids | `machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#machineRepairQuote` | source-verified |
| Parts delay | `repairPartsDelayDays(partsInStock, peakSeason)` → 0 if stocked, 5 peak, 2 off-peak; `isPeakRepairSeason` days 110–150 and 270–310 | `machinery.ts#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Downtime | `repairDowntimeDays` = base 2 (gain ≤ 20) or 4 (else) + parts delay − express − yard | `machinery.ts#repairDowntimeDays` | source-verified |
| Repair mutation | `repair_machine` validates machine, computes gain/cost, refuses full-condition/pending, sets `outOfService`, `readyTick`, persists `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`; completion pass restores condition via `repairMachine` and resumes paused orders | `src/farmbench/tools/registry/machinery-repair.ts` (`name: 'repair_machine'`); `machinery-system.ts#createMachinerySystem` | source-verified |
| Cold start | `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` = 0 if not freezing or winter diesel, else 0.25; machineCapability emits `COLD_START_REFUSED` with `enablingTool: 'refuel'`; machine carries `coldStartRiskPct` | `machinery.ts#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`; `machine-capability.ts#machineCapabilityVerdict`; `machinery-system.ts` | source-verified |
| Lay-up tool | `lay_up_machine` (domain `machinery`, phase `M/A/E`); requires covered, intact shed with space (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`); status codes explicit; posts one 8,500¢ `repairs`/`cash` ledger line; stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpStructureId` | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`; `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (8,500) | source-verified |
| Night lay-up | `applyMachineLayUp` runs on Night: automatic in freezing season, or on `layUpRequested`; checks shed (`coveredShedForNightLayUp`), refuses busy/out-of-service, posts 8,500¢ once, stamps protection, emits `MACHINE_LAID_UP` | `machinery-system.ts#applyMachineLayUp` | source-verified |
| Lay-up consequence | Laid-up machines are excluded from work capacity/binding (`machineLaidUpForYear`) and cold soak; `laidUp` gates `configure_machine` binding (`MACHINE_LAID_UP`, enabling `unlay_machine`) | `capacity.ts`, `machinery-configure.ts#resolveFleetBinding`, `machinery-system.ts#applyMachineColdExposure` | source-verified |
| Unlay | `unlay_machine` (phase `M/A/E`) clears the stamp at the storage-prep price | `machinery-logistics.ts#unLayUpToolEntry` | source-verified |
| Persisted state | `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`, `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `winterDiesel` | `state/land-state.ts` | source-verified |
| Invariants | Laid-up machine must reference an existing shed (`layUpStructureId` invariant); machine condition/resale finite | `invariants.ts` | source-verified |

## Complete trace

- **Public tools**: `repair_machine` (`M/A/E`), `schedule_maintenance`
  (`M/A/E`), `lay_up_machine` (`M/A/E`), `unlay_machine` (`M/A/E`),
  `get_machinery_status` (`*`), `refuel` (`M/A/E`).
- **Registration / availability**: all in `TOOL_REGISTRY`; phase-gated; no
  availability predicate.
- **Handler / engine**: repair handler → `machineRepairQuote` /
  `repairMachine`; lay-up handler → shed check → ledger + stamps; Night
  `applyMachineLayUp` for automatic/queued lay-up.
- **Scheduler / Night caller**: Night pass calls `applyMachineLayUp`,
  `applyMachineColdExposure`, `repossessExpiredLeases`, `settleMachineSpills`;
  repair completion pass reads `repairResumeWorkOrderIds`.
- **Persisted state / invariants**: stamps above; shed reference invariant.
- **Observation / alert**: `get_machinery_status` exposes hours until service,
  odometer, parts status, repair time/vendor, lay-up fields, cold-start risk;
  deadlines alert `shop:due_service` → `schedule_maintenance`; alert for
  `machine:laid_up` → `unlay_machine`; `machine:condition_service` → repair.
- **Ledger / NAV**: repair posts repairs/cash; service posts the maintenance
  cost; lay-up posts 8,500¢ once; NAV machinery value reflects condition.
- **Evidence class**: source-verified.

## Gaps recorded

- Lay-up requires an owned covered machine shed with free space; a farm with no
  shed cannot lay up and receives `NO_COVERED_STORAGE` (the enabling path is the
  separate `barn-and-machine-shed` audit, not this entity).
- Because `loaderFuelStamp` stamps a 70 L tank on the forks (`F-SLF-04`), the
  forks independently enters the cold-start regime and can be refueled, which
  diverges from a tankless attachment.

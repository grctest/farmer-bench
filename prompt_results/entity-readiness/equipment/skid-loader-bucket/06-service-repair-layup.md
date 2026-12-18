# Stage 6: Service, repair and lay-up

**Stage verdict: Partially functional** — service/repair operate on the bucket's own condition and hours; Night lay-up is automatic for every machine in a freezing season, so `layUpRequested` is a dead gate (Low finding). Evidence class **source-verified**; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance` (47), `repair_machine` (46/46.5), `lay_up_machine` (72.8), `unlay_machine` all registered and provider-visible |
| Reachable | PASS | Service gate reads persisted hours/km; repair quote reads persisted resale; lay-up needs a covered shed and 8,500c |
| Executed | PASS | Night service reset, idempotent repair and protective lay-up are live |
| Effective | PARTIAL | Condition/hours reset correctly; Night auto-lay-up bypasses the tool's request decision (Low) |
| Observable and recoverable | PASS | `SERVICE_NOT_DUE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY` with enabling tools |
| Settled and durable | PASS | Service/repair/lay-up ledger entries post once; stamps survive ticks |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed |

## Complete trace

- **Public tool/action & schema:** `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` 1610–1675), `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` 57–446), `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` 1517–1745, closed `inputSchema` with aliases and `dry_run`), `unlay_machine` (1751+).
- **Registration & availability predicate:** unique names in `TOOL_REGISTRY`; `layUpToolEntry`/`unLayUpToolEntry` spread into `machineryToolEntries` (registry 2039–2040); phase `M/A/E`.
- **Handler:** repair handler validates machine, cash and quote (`machinery-repair.ts` 94–446); lay-up handler validates covered shed, cash, busy state and posts `repairs`/`cash` once (1562–1742).
- **Engine mutation:** `src/farmbench/engine/machinery.ts#machineHoursUntilService` (240), `#machineServiceOverdue` (747), `#machineRepairQuote` (1129–1172), `#repairQuoteCents` (1042), `#repairPartsDelayDays` (997), `#repairDowntimeDays` (1011), `#applyIdempotentRepair` (2588); `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2442–2564).
- **Scheduler/Night caller:** `createMachinerySystem` runs `completeReadyRepairs` (269), `applyMachineOdometer` (671), `applyMachineLayUp` (677), `applyDeliveryNotices` (687); `src/farmbench/engine/shop.ts#completeRepairJob` is the alternate shop path.
- **Persisted state & invariants:** `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`; invariant check validates lay-up structure references (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`, 799–804).
- **Observation/alert:** `src/farmbench/engine/observe-alerts.ts` due-service alert (1097–1110, `enablingTool: 'schedule_maintenance'`), condition-service alert (1700–1709, `enablingTool: 'repair_machine'`), laid-up alert (1678–1685, `enablingTool: 'unlay_machine'`).
- **Ledger/NAV settlement:** repair `partsCents + labourCents` equals the repairs-account debit (`machineRepairQuote` 1158–1171); lay-up posts one 8,500c `repairs`/`cash` pair (`MACHINE_LAY_UP_COST_CENTS`, `machinery-system.ts` 2356).
- **Exact source symbols:** `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS` (237 = 100), `#MACHINE_SERVICE_DISTANCE_KM` (657 = 500), `#GROUNDED_CONDITION` (651 = 40), `#COLD_START_UPSET_PCT` (1585 = 0.25); `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` (2361), `#applyMachineLayUp` (2442).

## Entity-specific checks (prompt section 3, stage 6)

- **100 h / 500 km service clock, source-verified:** `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))` (240–247); `machineServiceOverdue` also returns true at `odometerKm ≥ 500` (747–755). `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase in every ruleset (671); CHANGELOG line 139 records the odometer fix (**committed-artifact**). `resolveFleetBinding` refuses a serviced-unready attachment with `DUE_SERVICE`/`schedule_maintenance` (129–138).
- **Repair quote, parts delay, cold start, source-verified:** `repairQuoteCents = round(resaleValueAtCondition × gain/100)` (1042–1054); `repairPartsDelayDays` = 0 stocked / 5 peak / 2 otherwise (997–1003); `machineBreakdownProbability` caps at 0.6 and adds `coldRisk` from `coldStartFailureRisk` (`machinery.ts` 317–335, 1589–1595); `coldStartFailureRisk(winterDiesel=false, freezing=true) = 0.25` and is surfaced on the bucket because `loaderFuelStamp` stamps `winterDiesel: false` and a 70 L tank.
- **Lay-up on the bucket's own condition/hours, source-verified:** `lay_up_machine` posts once, stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId` (1659–1688); the lay-up gate in `resolveFleetBinding` (91–102) and `machineCapabilityVerdict` blocks a laid-up bucket from binding until `unlay_machine`.
- **Night auto-lay-up (finding SLB-LAYUP-AUTO), source-verified:** `applyMachineLayUp` begins `const automatic = true; if (automatic) { if (!isFreezingSeason(clock.day)) return state; }` (2443–2445). The `layUpRequested` checks at 2446–2459 and 2463 are unreachable, so **every** owned machine (including the bucket) is laid up and charged 8,500c on the first freezing night whether or not the agent called `lay_up_machine`. The tool remains live for earlier/manual lay-up and posts explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes (1568–1597), so it is not a no-op; the gap is the dead request gate and forced annual cost. **Low.**

## Resolved since prior audit (do not re-report as open)

- **COMMON-08** ("lay-up is a silent Night no-op"): **resolved source-verified** — `lay_up_machine` is provider-visible, returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500c ledger line (1517–1742). The separate auto-lay-up drift above is a new, narrower Low finding, not a re-report.
- **F-EQ-02** ("odometer live only in realism ruleset"): **resolved source-verified** — `#applyMachineOdometer` runs unconditionally at 671 in every ruleset; `src/farmbench/engine/machinery.ts#recordMachineDistanceKm` remains the realism-only writer.

## Findings

- **SLB-LAYUP-AUTO (Low, open)** — Night lay-up ignores `layUpRequested`; every machine is laid up and charged automatically in freezing season. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).

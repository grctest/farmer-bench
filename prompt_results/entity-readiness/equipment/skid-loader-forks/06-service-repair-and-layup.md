# Stage 6 — Service, repair and lay-up

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe. The 100 h / 500 km service clock, repair quotes/parts delays and `lay_up_machine`/`applyMachineLayUp` operate on `skid_loader_forks`'s own condition and hours.

Service clock: `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100` (line 237), `#MACHINE_SERVICE_DISTANCE_KM = 500` (line 657), `machineHoursUntilService` (line 240–247), `machineServiceOverdue` (line 747–755, either clock), `machineMaintenanceCostCents` (line 253–262, floored at NAV uplift so service cannot mint NAV). `schedule_maintenance` (`tools/registry/machinery.ts:1610+`) refuses unless `serviceDue`, so a flat-fee reset is not on demand. Night `runScheduledMaintenance` (`machinery-system.ts:673`) applies due service; the odometer advances every phase via `applyMachineOdometer` (line 671), so the 500 km clock is reachable in all rulesets (F-EQ-02 resolved).

Repair: `repair_machine` (`tools/registry/machinery-repair.ts#repairToolEntries`, line 57+) reads `conditionGain` from args (default 20), validates, derives `resumeWorkOrderIds = pausedWorkOrderIdsForMachine(...)` (line 303, engine `machinery.ts#pausedWorkOrderIdsForMachine` line 1178), calls `machineRepairQuote` (`machinery.ts#machineRepairQuote` line 1129) which combines `dealerRepairQuoteCents` → `repairQuoteCents` (line 1042–1054), `repairDowntimeDays` (line 1011–1039) and `repairPartsDelayDays` (line 997–1003, 0/5/2 days), posts `partsCents + labourCents` to repairs and consumes a spare-parts lot for yard repair (line 247–317, 430–441), and calls `repairMachine` (line 466–475) → `withRecomputedResale` on the machine's own condition. Idempotent `lastRepairKey` (line 324–337). `completeReadyRepairs` (`machinery-system.ts:1049–1097`) clears `outOfService` at readyTick and resumes exactly the persisted `repairResumeWorkOrderIds`. `coldStartFailureRisk` (`machinery.ts#coldStartFailureRisk` line 1589, `COLD_START_UPSET_PCT = 0.25` line 1585) feeds both breakdown uplift (line 367–373) and cold-soak loss (`machineColdExposureLossPct`, line 1615–1632) on the forks' own fuel/condition seams; acquisition stamps `winterExposureEligible: true` so a tankless implement is not skipped, and forks additionally has a 70 L tank via `loaderFuelStamp`.

Lay-up: `lay_up_machine` (`tools/registry/machinery-logistics.ts#layUpToolEntry`, order 72.8, `M/A/E`, hand-written closed `inputSchema` with `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`, line 1517–1545) is provider-visible. It refuses `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS` + `borrow_operating_line`, `MACHINE_BUSY`, `ALREADY_LAID_UP`, returns `PREVIEW_ONLY` for `dry_run`, then posts one balanced 8,500¢ repairs/cash ledger line (`MACHINE_LAY_UP_COST_CENTS = 8_500`, `machinery-system.ts:2356`) and stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpRequested:false`, plus `MACHINE_LAY_UP_NOTICE` (line 1642–1703). Night `applyMachineLayUp` (`machinery-system.ts:2442+`) handles `layUpRequested` in standard runs; `applyMachineColdExposure` (line 2617+) gives laid-up machines no cold loss. `draw_machine_from_layup`/`unlay_machine` are registered as separate entries (machinery-logistics.ts, machinery.ts:2039–2040), so the state is recoverable. COMMON-08 (silent Night no-op) is resolved.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup` single provider-visible registrations; lay-up schema explicit |
| Reachable | PASS | `M/A/E`; service due from persisted hours/km; shed/cash/work-order gates visible |
| Executed | PASS | Night `runScheduledMaintenance`/`completeReadyRepairs`/`applyMachineLayUp`; repair handler posts one priced job and stamps resume list |
| Effective | PASS | condition/hours/resale restored, `outOfService`/readyTick set, laidUp/cold-exposure exemption applied to the forks record |
| Observable and recoverable | PASS | `DUE_SERVICE`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `MACHINE_BUSY`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`; `unlay_machine`/`repair_machine` enabling tools |
| Settled and durable | PASS | ledger repairs/cash once per repair or lay-up, once-keys, resume stamps, invariant sweeps at effect/tick boundaries |
| Repeatable and economical | NOT VERIFIED | source-only; second-season persistence of hours/condition proven by stamping but not run |

## Trace

`get_machinery_status` (hours/km/service due) → `schedule_maintenance`/`repair_machine`/`lay_up_machine` invoke → engine `machineRepairQuote`/`repairMachine`/`postLedgerEntry` → Night `createMachinerySystem` (`runScheduledMaintenance`, `completeReadyRepairs`, `applyMachineLayUp`, `applyMachineColdExposure`) → `state.machinery.machines` + ledger → dispatcher `assertStateInvariants` → observation. Evidence class: **source-verified**.

Back to the [pack index](README.md).

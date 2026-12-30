# 02. Machine readiness

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Fully functional.** Service scheduling, dealer/yard/shop repair with parts and downtime, calibration (including the combine base-loss debit), fuel reserve/cold-start gates and Night execution are all wired to real state changes, ledger postings, and paused-order recovery.

## Evidence matrix

| Gate | Evidence | Source | Class |
|---|---|---|---|
| `schedule_maintenance` exposed | Single entry, order 47, `phase: 'E'`; handler requires the machine to be service-due (`machineServiceOverdue` 100 h or `odometerKm ≥ 500`), else `SERVICE_NOT_DUE`; refuses double-scheduling with `MAINTENANCE_ALREADY_SCHEDULED`; stamps `maintenanceScheduled: true` | `src/farmbench/tools/registry/machinery.ts:1733` | source-verified |
| Service executes at Night | `createMachinerySystem` calls `runScheduledMaintenance` in the Night pass; it charges the exact quote via repairs/cash ledger entry, heals condition to 100, resets `lastServiceEngineHours` and `odometerKm`, clears the flag, emits `MAINTENANCE_COMPLETED`; insufficient cash defers with `MAINTENANCE_DEFERRED` and no partial posting | `src/farmbench/engine/machinery-system.ts:2829-2950` (call at `:734`) | source-verified |
| `repair_machine` exposed | Single entry, order 46, `phase: 'M/A/E'`; args `machineId`, `conditionGain` (1–100), `vendor` (dealer/yard), `workerId`, `express`; refuses unknown machine, full-condition machine, and re-quoting an in-progress repair (`outOfService && readyTick > ticks`) | `src/farmbench/tools/registry/machinery-repair.ts:53` | source-verified |
| Repair quote / downtime | `repairQuoteCents` + `repairPartsDelayDays` + `repairDowntimeDays` compose one `machineRepairQuote` (`partsCents`, `labourCents`, `days`, `resumeWorkOrderIds`); `partsCents + labourCents` matches the repairs debit; `conditional` zero-cash path for parts-only; express adds 50% and saves a day; yard halves cash and needs an employed worker | `src/farmbench/engine/machinery.ts:1045`, `:1059`, `:1090`; `src/farmbench/tools/registry/machinery-repair.ts:70-200` | source-verified |
| Repair downtime gates later work | `repairMachine` / tool set `outOfService` and `readyTick`; `machineGrounded` and `machineCapabilityVerdict` refuse binding a down/grounded unit; `resolveFleetBinding` refuses out-of-service/grounded/laid-up/lease-expired/undelivered/overdue-service implements | `src/farmbench/engine/machinery.ts:453`, `:767`; `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Paused-order recovery | Repair persists `repairResumeWorkOrderIds`; `createMachinerySystem`'s completion pass resumes exactly that list (`pausedWorkOrderIdsForMachine`); the scheduler also has the machine-breakdown recovery path | `src/farmbench/engine/machinery-system.ts` (completion pass), `src/farmbench/engine/scheduler/index.ts:1890-1910` | source-verified |
| `manage_shop` exposed | Single entry, order 112.1, `phase: 'M/A/E'`, actions `due`/`order`/`open`/`complete`/`upgrade`/`status`; `orderParts` lead time; `openRepairJob` gates on on-hand parts and 16 bay-hours (4 h/job); `completeRepairJob` applies the real `repairMachine` gain, clears `outOfService`, resets service clocks for service jobs | `src/farmbench/tools/registry/shop.ts:23`; `src/farmbench/engine/shop.ts` | source-verified |
| Shop is opt-in seam, not a work-order blocker | Shop jobs clear through `completeRepairJob`; `maintenanceDue` merges hour-based and dated inspections; nothing in the harvest completion path imports the shop | `src/farmbench/engine/shop.ts`, `src/farmbench/engine/machinery-system.ts` | source-verified |
| `calibrate_equipment` exposed | Single entry, order 69, `phase: 'M/A/E'`; requires a valid catalog-applicable `kind` (`CALIBRATION_KINDS` includes `combine`); refuses unknown machine, non-applicable kind, laid-up machine and freezing ground before any write; stamps `calibrationDays[kind] = dayOrdinal`; consumes published worker hours (owner default or hired hand pay+fatiuge) | `src/farmbench/tools/registry/machinery-logistics.ts:122`; `src/farmbench/engine/calibration.ts:39`, `:76` | source-verified |
| Combine calibration is live | `CALIBRATION_INTERVAL_DAYS.combine = 365`; a missing stamp reads as overdue (`calibrationOverdue` returns true), so the 2-point `COMBINE_ROTOR_LOSS_BASE_PCT` debit applies until calibrated | `src/farmbench/engine/calibration.ts:76`, `:293`; `src/farmbench/engine/crop-completion-harvest.ts:1090` | source-verified |
| `refuel` exposed | Single entry, order 73, `phase: 'M/A/E'`; integer litres > 0, source `yard`/`pump`, caller `grade` echoed; charges `dieselQuoteCentsPerL` with shocks/macro and delivery/bulk (`2% ≥500 L`, `5% ≥1000 L`); yard tank 2,000 L and 5 L reserve; winter grade protects cold starts; yard-tank leak and contamination lots settle | `src/farmbench/tools/registry/machinery-logistics.ts:771`; `src/farmbench/engine/machinery.ts` (`FUEL_TANK_RESERVE_L`, `YARD_TANK_CAPACITY_L`), `src/farmbench/engine/fuel-pricing.ts` | source-verified |
| Cold start | `coldStartFailureRisk(winterDiesel, freezing)` returns 0.25 when summer fuel/freezing else 0; `COLD_WEAR_MULTIPLIER = 4` multiplies Night wear on freezing machines; observed on `get_machinery_status.coldStartRiskPct` | `src/farmbench/engine/machinery.ts:154`, `:1660`, `:1664`; `src/farmbench/engine/machinery-system.ts:378`, `:472` | source-verified |
| Grounding | `machineGrounded` reads `condition ≤ 0` or `outOfService` (and grounding condition threshold); `machineWorkRateFactor` returns 0 below `GROUNDED_CONDITION` | `src/farmbench/engine/machinery.ts:767` | source-verified |
| Wear / breakdown | `applyMachineWear` on Night + working hours; `breakdownHazard`/`rollBreakdown` produce failure → `outOfService`/repair path; headers break on cutting hours via `headerBreakageHazard` | `src/farmbench/engine/machinery.ts:252`, `:288`, `:433` | source-verified |
| Axle limit owner | `axleLimitLb` is in `calibrated-livestock.ts` (month-based spring/frost limit); the earlier `crop-haul` reference resolves through the same calibrated table | `src/farmbench/engine/calibrated-livestock.ts:710` | source-verified |
| Observability | `get_machinery_status` exposes condition, out-of-service, `readyTick`, `hoursUntilService`, `odometerKm`, `maintenanceScheduled`, `calibration.overdueKinds`, fuel/cold fields; alerts via `SERVICE_DUE` notice and `COMBINE_UNCALIBRATED` notice | `src/farmbench/tools/registry/machinery.ts:645-820`; `src/farmbench/engine/machinery-system.ts:2850`, `:1630` | source-verified |

## Trace

- **Tool → handler → mutation:** `schedule_maintenance` only sets `maintenanceScheduled`; the Night `runScheduledMaintenance` is the sole executor and ledger poster. `calibrate_equipment` writes `calibrationDays` and labour hours; `refuel` moves litres from yard/pump to the machine tank and posts fuel cost; `repair_machine` and `manage_shop open/complete` post repairs/cash and set/extinguish `outOfService` + `readyTick`.
- **Scheduler/Night caller:** `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:266`) runs each tick; the Night branch calls scheduled maintenance, lay-up, cold exposure, lease repossess, spills and yard-tank leak.
- **Persisted state and invariants:** machine `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, `calibrationDays`, `fuelTankL`, `winterDiesel`, `maintenanceScheduled`; validated by `assertStateInvariants` (machine range checks).
- **Observability / recovery:** `get_machinery_status` + notices; recovery is `repair_machine` (dealer/yard) or `manage_shop complete`, plus automatic resume of `repairResumeWorkOrderIds` and the scheduler's breakdown recovery.
- **Ledger / NAV:** repairs + fuel post balanced entries; machine condition drives `resaleValueCents` and NAV through `withRecomputedResale`.

## Status

- Exposed: yes
- Reachable: yes (no prerequisites; `phase` gating correct)
- Executed: yes, including Night service and repair resume
- Effective: yes (wear, breakdown, service reset, calibration base loss, fuel/cold)
- Observable / recoverable: yes
- Settled / durable: yes (balanced ledger postings; persisted seams; invariants)
- **Outcome:** fully functional; no blockers.

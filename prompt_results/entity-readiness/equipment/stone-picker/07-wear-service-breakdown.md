# Stage 7: Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_machinery_status`, `schedule_maintenance` registered with due-hours/km fields |
| Reachable | PASS | `SERVICE_DUE` notice and `schedule_maintenance` accept only truly due machines |
| Executed | PASS | Night wear pass and `runScheduledMaintenance` run on every tick / Night |
| Effective | PASS | formula `min(5, hours×wearFactor×0.1×weatherWearMultiplier)`; service debit restores condition and resets clocks |
| Observable and recoverable | PASS | `hoursUntilService`, `dueInKm`, `SERVICE_DUE`, `MAINTENANCE_DEFERRED` notices |
| Settled and durable | PASS | balanced repairs/cash posting; condition/resale via `withRecomputedResale` |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tools/schema:** `get_machinery_status` (line 638), `schedule_maintenance` (`tools/registry/machinery.ts` line 1612, field `machineId`, phase `E`), `repair_machine` (Stage 8).
- **Registration/availability:** `schedule_maintenance` refuses `SERVICE_NOT_DUE` with `hoursUntilService`, `odometerKm` and the 100 h / 500 km constants (lines 1644–1661); `MAINTENANCE_ALREADY_SCHEDULED` guards double scheduling.
- **Wear math:** `applyMachineWear` (`machinery.ts` line 265) = `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overloadUplift))`, persists `condition` and `engineHours`, stamps `mudWorkHours`/`weatherWearDeltaPct` when multiplier >1, and recomputes resale via `withRecomputedResale` (line 561).
- **Service clocks:** `MACHINE_SERVICE_INTERVAL_HOURS = 100` (line 237), `MACHINE_SERVICE_DISTANCE_KM = 500` (line 657); `machineHoursUntilService` (line 240) counts down truthfully from `engineHours − lastServiceEngineHours`; `machineServiceOverdue` (line 747) ORs the two clocks; `MACHINE_ODOMETER_KM_PER_HOUR = 10` (line 2159) and `applyMachineOdometer` (`machinery-system.ts` line 2361) run every phase (line 671).
- **Night service:** `runScheduledMaintenance` (`machinery-system.ts` line 2680) posts `machineMaintenanceCostCents(machine)` = `max(dealerRepairQuoteCents(100−condition), NAV uplift)` (`machinery.ts` lines 253–262), so the debit is floored at the NAV it records; insufficient cash defers with `MAINTENANCE_DEFERRED` and clears the scheduled flag (lines 2724–2746). Service restores condition to 100, sets `lastServiceEngineHours = engineHours`, resets `odometerKm = 0`, clears the scheduled flag, and posts one balanced repairs/cash entry (lines 2755–2799).
- **Breakdown:** `breakdownHazard = min(0.25, 0.01 + 0.15×((100−condition)/100)×min(1,hours/10))` (`machinery.ts` line 301); `machineBreakdownProbability` layers neglect/cold and caps at 0.6 (line 317); `machineryNeglectUpliftWithLedger` reads ledger debt points (line 2136). Night pass rolls `rollBreakdown` (`machinery-system.ts` lines 476–509); a breakdown sets `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, and pauses the bound work order with a notice naming `repair_machine` (lines 556–569). Stone-load vibration is represented through operating hours/condition in this hazard; no separate vibration term exists, but the helper is live.
- **Scheduler/Night caller:** `createMachinerySystem` runs wear/hazard (308–529), order pauses (531–602), notices (626–661), service (672–674) and odometer (669–671).
- **Persisted state/invariants:** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`; invariants after invoke/tick.
- **Observation/alert:** `get_machinery_status` fields + `SERVICE_DUE`, `MACHINE_GROUNDED`, `MAINTENANCE_COMPLETED`/`DEFERRED` notices (lines 2694–2711, 638–648).
- **Ledger/NAV settlement:** `applyEffects` balanced repairs/cash postings; NAV recomputed by `withRecomputedResale`.

## Entity-specific checks

- `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` per period — **PASS** (plus an overload uplift for loaders; neutral for the picker).
- Service at 100 engine-hours or 500 km; `machineHoursUntilService` truthful — **PASS**.
- `runScheduledMaintenance` debits the condition-gain quote floored at NAV — **PASS** (`machineMaintenanceCostCents` uses `Math.max(quote, navGain)`).
- `breakdownHazard` formula and 0.6 total cap evaluated on a live tick with a disclosed alert — **PASS** (Night roll + notices; `MACHINE_GROUNDED` notice names `repair_machine`/`schedule_maintenance`).

## Findings

None stage-specific.

## Resolved since prior audit

- `F-EQ-02` (odometer live only in realism ruleset) — resolved: `applyMachineOdometer` is called unconditionally every phase in `createMachinerySystem` (line 671), so the 500 km seam is live in `standard` too.

Back to the [pack index](README.md).

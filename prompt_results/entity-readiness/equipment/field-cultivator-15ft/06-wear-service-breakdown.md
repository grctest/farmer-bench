# 6. Wear, service and breakdown

## Scope

`applyMachineWear` must add min(5, hours × wearFactor × 0.1 ×
`weatherWearMultiplier`) per cultivation event with cold-season wearFactor 4
against 0.5 in mild conditions. Verify service is due at 100 engine-hours or
500 km via `machineHoursUntilService` and `runScheduledMaintenance` at the
condition-gain repair quote (floored at the restored NAV), that
`breakdownHazard` is min(.25, .01 + .15 × ((100−condition)/100) ×
min(1, hours/10)) capped at 0.6, and that `machineWorkRateFactor` (1 at
condition ≥ 70, 0.8–0.9 at 40–69, grounded below 40) reduces real acres
worked and therefore seedbed quality.

## Verdict

**Partially functional** — wear, service, breakdown, structural break and
work rate are live. The depth-gauge calibration fuel uplift is the only
missing leg (FC-01).

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Wear per event | n/a (tick) | active order progressed this tick | `applyMachineWear(machine, {hours, wearFactor, weather})` adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier(weather))` to condition; `wearFactor = (freezing ? 4 : 0.5) × (1 + fuelQuality) × (1 + fouling)` | condition written through `withRecomputedResale`; both tractor and bound cultivator wear on their own records | `get_machinery_status` shows condition, `appliedWearMultiplier` when freezing | resale/NAV recomputed each write | `src/farmbench/engine/machinery.ts:154`, `:166-220`, `:252-286`; `src/farmbench/engine/machinery-system.ts:470-500` | `source-verified` |
| Work-rate factor | n/a (scheduler) | active order with attachment | `machineWorkRateFactor(condition)`: 1 at ≥ 70, `0.8 + (c−40)/30 × 0.1` for 40–69 (60 → 0.867), 0 below 40 | productive hours scale; lower rate also feeds `machinePhysicsForOrder().conditionFactor` → higher weed multiplier, higher compaction retention, lower residue retention | `get_machinery_status` shows condition; `observe-views` raises a rate warning when < 1 | more hours → more fuel and operator hours | `src/farmbench/engine/machinery.ts:362-370`; `src/farmbench/engine/crop-operations.ts:440`, `:1926-1950` | `source-verified` |
| Grounding | `get_machinery_status` | any phase | `machineGrounded(machine)` ⇔ condition < 40 | activation and dispatch refuse `MACHINE_OUT_OF_SERVICE` with `reason: 'grounded_until_serviced'` | notice code `MACHINE_GROUNDED` → `repair_machine` | none | `src/farmbench/engine/machinery.ts:640`, `:767-770`; `src/farmbench/engine/scheduler/machine-capability.ts:196-207`; `src/farmbench/engine/observe-alerts.ts:5583` | `source-verified` |
| Service interval | `schedule_maintenance {machineId}`; `get_machinery_status` | domain `machinery`, phase `M/A/E` | `machineHoursUntilService(machine) = 100 − (engineHours − lastServiceEngineHours)` (tractor) / distance 500 km on tractor-drawn kit via `odometerKm`; `machineServiceOverdue` true at 0 or km ≥ 500 | `maintenanceScheduled`, `lastServiceEngineHours`, `odometerKm` persisted; `applyMachineOdometer` runs in every ruleset every phase | `SERVICE_DUE` notice names `schedule_maintenance`; status publishes `hoursUntilService`, `dueInKm`, `maintenanceScheduled` | maintenance charge posted at Night | `src/farmbench/engine/machinery.ts:224-238`, `:792-800`; `src/farmbench/engine/machinery-system.ts:2518-2542`, `:2829+` | `source-verified`; committed test FC-08 |
| Scheduled maintenance settlement | n/a (Night) | due or explicitly booked machine | `runScheduledMaintenance`: if due or booked → charge `machineMaintenanceCostCents(machine)` = max(repair quote for the condition gain, restored NAV gain), reset `lastServiceEngineHours` to current engine hours and odometer to 0; insufficient cash defers with no partial post | service flags reset; invariant checks non-negative counters | `SERVICE_DUE` notice; `maintenanceScheduled` cleared | one `repairs` debit / `cash` credit (via `applyEffects`) | `src/farmbench/engine/machinery.ts:240-250`; `src/farmbench/engine/machinery-system.ts:2829-2900` | `source-verified` |
| Breakdown hazard | n/a (Night) | worked machine with hours > 0 | `breakdownHazard = min(0.25, 0.01 + 0.15 × ((100−c)/100) × min(1, h/10))`; `machineBreakdownProbability` caps at 0.6 and adds neglect/cold uplift | `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor: 'dealer'`, `partsStatus`, `workshopJobId`; order paused `machine breakdown` | `MACHINE_BREAKDOWN` notice → `repair_machine`; status shows `outOfService`, `readyTick`, `repairTimeDays` | repair priced later through `repair_machine`; no automatic cash post on the break itself | `src/farmbench/engine/machinery.ts:288-330`, `:433-451`; `src/farmbench/engine/machinery-system.ts:502-560` | `source-verified` |
| Tillage structural break | n/a (Night) | worked `till_soil`/`deep_till` implement | `tillageImplementBreakageHazard(hours, condition, deepPass)` capped at 0.12; rolled on the implement id at Night | implement `outOfService: true`; a broken implement blocks the tractor order too (`workingMachineId` check) | `MACHINE_BREAKDOWN`; the paused order reason is `machine breakdown` | repair later | `src/farmbench/engine/machinery-system.ts:1812-1838`, `:490-535`, `:622-640` | `source-verified` |
| Fuel-quality / fouling uplift | `clean_implement`, fuel contamination seams | `M/A/E` / Night | `fuelQualityUpliftPct` and `foulingWearUpliftPct(implementFoulingPct)` feed wearFactor; `clean_implement` resets `lastCleanoutDay` and posts its paid cost | `lastCleanoutDay` persisted; `implementFoulingPct` derived from residue history | cleanout notice / fuel-quality notices | `clean_implement` posts one cash debit | `src/farmbench/engine/machinery.ts:703-760`, `:2333+`; `src/farmbench/tools/registry/machinery-logistics.ts:437+` | `source-verified` |
| Depth-gauge calibration uplift | n/a | active `till` order | `regimeFuelUplift` on the tank draw omits the implement → 0 % uplift (see stage 4 / FC-01) | — | `CULTIVATOR_DEPTH_UNCALIBRATED` | uplift not posted on tank path | `src/farmbench/engine/machinery-system.ts:389-401` | `source-verified` (defect) |

## Trace

1. **Wear** is applied every phase for any machine whose order progressed
   that tick. The tiller wears per hour worked; at condition 60 the tractor
   and cultivator both lose `hours × 0.5 × 0.1` in mild weather (e.g. 7.3 h →
   0.37 points) and `hours × 4 × 0.1` (capped at 5) in freezing weather.
2. **Work rate**: at condition 60 the factor is 0.867, so a 40 ac field takes
   ~8.5 h instead of ~7.3 h, and the lower factor also degrades the seedbed
   (weed multiplier and compaction retention read `conditionFactor`).
3. **Service**: the tractor crosses 100 engine-hours (or the pair crosses
   500 km) → `machineServiceOverdue` true → dispatch refuses `DUE_SERVICE`
   naming `schedule_maintenance`; `runScheduledMaintenance` charges the
   condition-gain quote at Night and resets the service clocks. The cultivator
   itself carries no engine hours; its service seam is the 500 km odometer
   from `applyMachineOdometer`.
4. **Breakdown**: the per-tick probability is bounded at 0.25 by
   `breakdownHazard` and 0.6 in `machineBreakdownProbability`. A break sets
   `outOfService` and pauses any bound order with `machine breakdown`.
5. **Tillage break** is separately rolled on the implement id at up to 12 %
   per worked Night, so a worn cultivator can break its own frame.

## Gaps

- **FC-01 (Medium).** The depth-gauge calibration fuel uplift is not charged
  in the on-board tank path.
- **Observation note.** `get_machinery_status` exposes condition and
  `hoursUntilService`, but there is no per-implement `calibrationDue` field for
  `cultivator_depth` beyond the generic `calibrationDueKinds`-style projection
  (see stage 4 status description). This is an advisory gap only.

## Evidence classes

- `source-verified`: wear formula, work rate, grounding, service, breakdown,
  structural break, fouling.
- `committed-artifact`: FC-08, FC-09, FC-13.
- `runtime-probed`: none.


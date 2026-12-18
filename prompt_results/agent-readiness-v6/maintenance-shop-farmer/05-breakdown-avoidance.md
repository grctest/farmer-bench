# Stage 5 — Breakdown avoidance

Persona question: does wear/hazard actually run on active work, do cold/fuel/terrain/neglect uplifts apply, do breakdowns pause orders and stamp a ready tick, and is there no hidden auto-resume?

## Gate result

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | No dedicated tool required; the stage is driven by the live `machinery` TickSystem plus `get_machinery_status`, `get_observation`, `manage_shop action=due`. [S] |
| Reachable | Pass | `createMachinerySystem` is a registered TickSystem (`name:'machinery'`) run on every tick; wear only accrues to machines bound to orders with `lastProgressTick === clock.ticks` and positive `lastProgressHours`. [S] |
| Executed | Pass | `applyMachineWear`, `breakdownHazard`/`machineBreakdownProbability`, `rollBreakdown`, `machineGrounded`, `COLD_WEAR_MULTIPLIER`, fuel/terrain/quality uplifts and neglect uplift all have live callers in `createMachinerySystem.run`. [S] |
| Effective | Pass | Condition and `resaleValueCents` fall through `withRecomputedResale`; engine hours accumulate; breakdown stamps `outOfService`, `readyTick`, `repairTimeDays`, `workshopJobId`; grounded machines stop orders. [S] |
| Observable/recoverable | Pass | `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `FROZEN_GROUND` notices with `enablingTool:'repair_machine'` where applicable; `paused_operator` orders surface an alert naming both `repair_machine` and `activate_work_order` (`lat.md/tools.md` observation contract). [S] |
| Settled/durable | Pass | Wear and breakdown write only state; cash is charged later by an explicit repair tool or Night service. `readyTick` survives ticks/phases until `completeReadyRepairs` sees it elapsed. [S] |
| Repeatable/economical | Pass | `rollBreakdown` uses the seeded `machinery` stream keyed by `(day, rngPhaseCoordinate(yearIndex, phase, 'machine', machineId))`; deterministic. [S] |

## Complete trace

- **Public tools / schema.** `get_machinery_status` discloses `condition`, `grounded`, `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `coldExposureApplicable`, `winterDiesel`, `fuelTankL`, `fuelCapacityL` (`src/farmbench/tools/registry/machinery.ts:691-740`). `manage_shop action=due` discloses inherited service state; `get_observation` carries the alerts. [S]
- **Registration / availability.** TickSystem `name:'machinery'` in `src/farmbench/engine/machinery-system.ts#createMachinerySystem:257-264`; run order documented in `lat.md/simulation.md`, no tool-phase gate. [S]
- **Handler / active-order caller.** For each order with `lastProgressTick === clock.ticks` and `lastProgressHours > 0`, the pass resolves `operatingOrder`, `hours`, `boundId`, `isPowerUnit`, `workWeatherContext`, `terrainFuelUplift`, `regimeFuelUplift`, `fuelBurnAgainstReserve`, and a per-machine `probability` (`machinery-system.ts:320-437`). A machine crossing `machineGrounded(machine)` mid-order stops the order and accrues no wear (`:335-347`). [S]
- **Engine mutation.** `applyMachineWear(machine, {hours, wearFactor, weather})` (`src/farmbench/engine/machinery.ts:265-295`): `wearPoints = min(5, hours*wearFactor*0.1*weatherMultiplier*(1+loaderOverloadUplift))`, `condition = max(0, condition-wearPoints)`, `engineHours += hours`, and `withRecomputedResale` recomputes resale. `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1+fuelQualityUpliftPct)` with `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:167`; `machinery-system.ts:438-440`). `breakdownHazard` = `min(0.25, 0.01+0.15*((100-condition)/100)*min(1,hours/10))` (`machinery.ts:301-311`); `machineBreakdownProbability` layers `machineryNeglectUpliftWithLedger(machine, machineryLedgerDebtPoints(next))` and cold risk, capped at 0.6 (`machinery.ts:317-335`; live caller `machinery-system.ts:423-437`). `rollBreakdown(seed, day, phase, machineId, probability, yearIndex)` uses the seeded `machinery` stream coordinate (`machinery.ts:446-463`; caller `machinery-system.ts:476-483`). Fuel burn uses `machineFuelBurnL(hours, rateLPerHour, fuelUplift)` (`machinery.ts:1552-1583`) and the reserve floor `FUEL_TANK_RESERVE_L=5` (`lat.md/machinery-labor.md:29`). Cold start risk = `COLD_START_UPSET_PCT = 0.25` when summer fuel in freezing weather, zero with winter diesel (`machinery.ts:1585-1595`). On a breakdown: `outOfService:true`, `readyTick=readyTickAfterDays(clock.ticks, days)` where `days` comes from `machineRepairQuote`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` (`machinery-system.ts:484-509`). [S]
- **Scheduler/Night caller.** The machinery pass is unconditional each tick; `runScheduledMaintenance` at Night (`:672-674`); `completeReadyRepairs` at the top of every tick (`:269`) returns machines at `readyTick` to service. T8 lay-up, cold exposure, yard-tank leak, delivery notices run in their Night branches (`:676-688`). [S]
- **Persisted state / invariants.** `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `readyTick`, `repairTimeDays`, `repairResumeWorkOrderIds`, `coldStartRiskPct`, `coldExposureCount`, `fuelTankL`, `fuelContaminationPct`; validated by `assertStateInvariants` after every committed tool call. [S]
- **Observation/alert.** `MACHINE_GROUNDED` notice names `repair_machine` or `schedule_maintenance` (`machinery-system.ts:638-648`); `IMPLEMENT_STRUCTURAL_BREAK` names `repair_machine` (`:650-661`); `MACHINE_COLD_EXPOSURE` tells the agent to lay up before a freeze (`machinery-system.ts:2665-2675`); cold-exposure comparator notices are advisory-only (`observe-views.ts:5151-5180`). [S]
- **Ledger/NAV.** Wear lowers `resaleValueCents` through `withRecomputedResale`, so NAV falls once per condition write. No cash posts on wear/breakdown; the later repair charges cash. Fire loss/posting is once-keyed (`settleMachineFireLoss`, `applyMachineFireDamage` → `withRecomputedResale`, `machinery.ts:2507-2527`), and pivot-fire exposure posts one keyed liability (`machinery-system.ts:1942-1964`). [S]

## No hidden auto-resume

`completeReadyRepairs` resumes only order ids explicitly persisted in `repairResumeWorkOrderIds` by the direct `repair_machine` tool (`registry/machinery-repair.ts:303-306,384-387`) and only when they are still `paused_operator` and have both `machineId` and `operatorId` (`machinery-system.ts:1061-1084`). Manual `resume_work_order` re-validates operator availability/qualification (`lat.md/scheduler.md#Carry-over and resume`), and an operator pause is never auto-resumed. `openRepairJob` does **not** stamp `repairResumeWorkOrderIds`, so shop jobs rely on explicit `activate_work_order` — an actionable path, not hidden state. [S]

## Evidence matrix

| Claim | Class | Source |
| --- | --- | --- |
| Wear/hazard have live active-order callers | [S] | `machinery-system.ts:320-528`, `machinery.ts#applyMachineWear/#breakdownHazard/#rollBreakdown` |
| Cold multiplier 4×, upset 25%, neglect uplift, fuel/terrain uplifts | [S] | `machinery.ts:167,1585-1595,2136-2156,1552-1583`; `machinery-system.ts:377-440` |
| Seeded breakdown coordinate | [S] | `machinery.ts#rollBreakdown:446-463` |
| Grounded machines stop orders | [S] | `machinery-system.ts:335-347`; `machinery.ts#machineGrounded:722-724` |
| Ready-tick return and no hidden auto-resume | [S] | `machinery-system.ts#completeReadyRepairs:1049-1084`, caller `:269` |
| Fire damage routes through canonical resale writer | [S] | `machinery.ts#applyMachineFireDamage:2507-2527`; callers `events.ts:1046`, `machinery-system.ts:311` |
| Runtime breakdown frequency for seed 1 / 365 days | Not re-probed | Static evidence only |

## Stage verdict

**Fully functional** on source evidence. All named helpers have live callers, gates are state-derived, and recovery is explicit. The stage's only cross-cutting defect is the fire-structure write noted in [06-value-effects.md](06-value-effects.md) / MSH-18.

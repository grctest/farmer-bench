# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_machinery_status` publishes condition, hours until service, odometer/km until service |
| Reachable | PASS | wear/breakdown run on every worked machine in the unconditional Night pass |
| Executed | PASS | `applyMachineWear`, `rollBreakdown`, `machineBreakdownProbability` all live |
| Effective | PASS | condition loss and work-rate derate reduce real acres; service quote floored at NAV uplift |
| Observable and recoverable | PASS | breakdown sets `outOfService`/`readyTick` and pauses orders with `repair_machine` hint |
| Settled and durable | PASS | `withRecomputedResale` on every condition write; once-keyed repair posting |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `get_machinery_status`, `schedule_maintenance` (`machinery.ts#machineryToolEntries`, order 47, phase `E`, queues routine service for the Night tick), `repair_machine`; paused-order alerts name `repair_machine` and `activate_work_order`. `runScheduledMaintenance` is the Night engine pass behind the tool.
- **Registration / availability.** All phase `M/A/E`; Night system runs every ruleset (`createMachinerySystem`).
- **Engine mutation.** `src/farmbench/engine/machinery.ts#applyMachineWear` (lines 265–295): wear points `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overloadUplift))`; cold `wearFactor = COLD_WEAR_MULTIPLIER = 4` vs `0.5` mild (`machinery-system.ts`, lines 438–440). `breakdownHazard` = `min(0.25, 0.01 + 0.15 × ((100-condition)/100) × min(1, hours/10))` (lines 301–311); `machineBreakdownProbability` caps the neglect/cold uplift at 0.6 (lines 317–335); `rollBreakdown` draws on the seeded `machinery` stream (lines 446–463). A breakdown stamps `outOfService: true`, `readyTick: readyTickAfterDays(...)`, `repairQuote.days` (machinery-system.ts, lines 484–509).
- **Service.** `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineHoursUntilService` (lines 240–247); `machineMaintenanceCostCents` quotes the condition-restoring repair floored at the NAV uplift (lines 253–262) so servicing cannot mint NAV; `runScheduledMaintenance` posts once. `applyMachineOdometer` runs on every Night in every ruleset (machinery-system.ts, lines 2361–2386), so the km leg is live for the tractor-drawn implement.
- **Work-rate consequence.** `machineWorkRateFactor`: 1 at condition ≥70, `0.8 + (condition-40)/30 × 0.1` for 40–69, **0** below `GROUNDED_CONDITION = 40` (lines 375–382). `scheduler/index.ts#runScheduler` multiplies productive hours by the tractor's and attachment's factors (lines 1108–1115), so a 0.8 factor at 9 ac/h is a large economic loss, not a cosmetic number.
- **Persisted state / invariants / observation / ledger.** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`, `lastServiceEngineHours`; `withRecomputedResale` recomputes NAV; `assertStateInvariants` at tick/post-invoke; wear/repair/service ledger postings once-keyed.
- **Exact symbols / evidence.** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#GROUNDED_CONDITION`, `#machineHoursUntilService`, `#machineMaintenanceCostCents`, `machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `scheduler/index.ts#runScheduler`. **Source-verified.**

## Entity-specific checks

- The 12.2 m planter wears on the same worked hours as the tractor; cold-season wear ×4 makes late/early work expensive.
- A degraded implement below condition 70 slows planted acres; below 40 it is grounded and cannot be bound.
- Service cost is floored at NAV uplift — no NAV minting via maintenance.

## Findings

None open at this stage.

Back to the [pack index](README.md).

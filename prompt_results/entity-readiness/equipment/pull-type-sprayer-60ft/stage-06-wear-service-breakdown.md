# Stage 6 — Wear, service and breakdown

**Stage verdict:** Partially functional. All named helpers are live with the advertised constants (wear `min(5, hours × wearFactor × 0.1 × weather)`, cold factor 2 vs mild 0.5, service at 100 h, breakdown hazard formula capped 0.25 with combined probability capped 0.6, work-rate bands). But these mutations target `order.machineId`; when the sprayer is the attached implement they hit the tractor/other machine, so the sprayer's own condition, resale, breakdown and reduced acre capacity never change from spraying.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 6.1 | `applyMachineWear` = min(5, hours×wearFactor×0.1×weather), caps condition ≥0 | source-verified | `machinery.ts#applyMachineWear:175-198` | Effective | Pass formula |
| 6.2 | Cold-season wearFactor 2, mild 0.5 | source-verified | `machinery-system.ts:218` (`wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `machinery.ts#COLD_WEAR_MULTIPLIER:83` | Effective | Pass |
| 6.3 | Service due at 100 h; `machineHoursUntilService` live | source-verified | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156`; `get_machinery_status:245-246` | Observable | Pass |
| 6.4 | `runScheduledMaintenance` at 2% of value + 12,000¢, posts once, defer notice on cash shortfall | source-verified | `machinery.ts:152-153,166-172`; `machinery-system.ts#runScheduledMaintenance:1139-1229`; tool `schedule_maintenance:639-675` | Settled | Pass |
| 6.5 | `breakdownHazard = min(.25, .01 + .15·((100-cond)/100)·min(1,hours/10))`; combined prob capped 0.6 | source-verified | `machinery.ts#breakdownHazard:201-211`; `machinery-system.ts:204-217` | Effective | Pass (prompt's "capped at 0.6" is the combined probability) |
| 6.6 | `machineWorkRateFactor`: 1 ≥70, 0.8–0.9 at 40–69, grounded <40 | source-verified | `machinery.ts#machineWorkRateFactor:214-221`, `#GROUNDED_CONDITION:332`, `#machineGrounded:401`; `scheduler/index.ts:598-602` | Effective | Pass formula; wrong subject — SPS-60-01 |
| 6.7 | Wear/breakdown applied to bound machine only | source-verified | `machinery-system.ts:159-166,218-259` | Effective | **Fail** — SPS-60-01 |
| 6.8 | Breakdown pauses active/reserved order with specific recovery alert | source-verified | `machinery-system.ts:262-275` (`pauseWorkOrder(...,'machine breakdown')`); `lat.md/tools.md:24` (alert names `repair_machine` + `activate_work_order`) | Observable+recoverable | Pass |
| 6.9 | Weather wear multiplier reaches wear through `MachineWeatherContext` | source-verified | `machinery-system.ts:174-180,249`; `machinery.ts#weatherWearMultiplier:95-118` | Effective | Pass (wrong subject) |
| 6.10 | Resale recomputed on every condition write | source-verified | `machinery.ts#withRecomputedResale:286-298` | Settled | Pass |

## Full end-to-end trace

**Public tool/action + exact schema.** `schedule_maintenance` (`registry/machinery.ts:639-675`), `get_machinery_status` (`:184-259`), `repair_machine` (stage 7). The wear/breakdown path itself has no public action — it is a Night/system consequence of running an order.

**Registration / availability predicate.** `schedule_maintenance` phase `E`, registered once via `machineryToolEntries`; no special availability predicate.

**Handler.** No handler for wear; `schedule_maintenance.invoke` sets `maintenanceScheduled: true` idempotently (`MAINTENANCE_ALREADY_SCHEDULED` guard at :658-663).

**Engine mutation.** `createMachinerySystem.run` finds the active order per machine by `order.machineId`, computes weather context, freezing, cold risk, `wearFactor`, `breakdownHazard`, rolls `rollBreakdown`, applies `applyMachineWear`, debits fuel, and pauses orders on breakdown/dry tank (`machinery-system.ts:150-290`). `withRecomputedResale` keeps resale in lockstep (`machinery.ts:286-298`).

**Scheduler/Night caller.** Machinery system runs in canonical order (`tick.ts#CANONICAL_SYSTEM_ORDER`); Night branch runs `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure` (`machinery-system.ts:301-309`).

**Persisted state + invariants.** `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`, `lastServiceEngineHours`, `fullConditionValueCents`, `resaleValueCents`, `coldExposureCount` on `MachineState`; invariants check non-negative safe integers and unique IDs (`invariants.ts:795,896-902`).

**Observation/alert.** `get_machinery_status` discloses condition, hours until service, grounded, repair state; breakdown pause alert names recovery tools (`lat.md/tools.md:24`).

**Ledger/NAV settlement.** Scheduled maintenance posts `repairs` debit / `cash` credit and condition gain (`machinery-system.ts:1151-1229`); breakdown repair posts via stage 7; resale feeds `scoreFarmRun.machinery` (`scoring.ts:461`).

**Exact source symbols.** `engine/machinery.ts#applyMachineWear:175`, `#breakdownHazard:201`, `#machineWorkRateFactor:214`, `#machineHoursUntilService:156`, `#withRecomputedResale:286`; `engine/machinery-system.ts:150-290,1139-1229`; `engine/scheduler/index.ts:598`; `tools/registry/machinery.ts#schedule_maintenance:639`.

## Findings raised here
- **SPS-60-01 (Critical)** — wear/breakdown/work-rate applied to the wrong machine; the sprayer's advertised life-cycle does not mutate.

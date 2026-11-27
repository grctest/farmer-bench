# Stage 6 — Wear, service and breakdown

This stage asks whether the header degrades with real work hours, whether condition raises breakdown risk, whether grounding removes it from capacity, whether fuel reflects the combine-plus-header load, and whether an imminent-service alert precedes failure. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_machinery_status`, `schedule_maintenance`, `repair_machine` are registered; wear helpers are engine-only by design. |
| Reachable | Pass | Available in `M/A/E`; no domain gate. |
| Executed | Partial | Wear/hazard/grounding run in the machinery tick, but only for `order.machineId` — normally the combine, not the header. |
| Effective | Partial | Helpers are real; the header has `engineHours: null` and no bound work order, so it never wears or grounds on the normal path. |
| Observable + recoverable | Partial | Condition/service-hours are exposed; no condition-band imminent-service alert for an hours-less header. |
| Settled + durable | Pass | Wear writes condition/resale via `withRecomputedResale`; breakdown pauses the order with `MACHINE_BREAKDOWN` alert. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; header-specific wear cost not measured. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Wear from hours | `harvest_field` (indirect) | field-work entry | machinery tick finds `operatingOrder` by `machineId` | `applyMachineWear` reduces condition | `createMachinerySystem.run` each tick | `machine.condition`, `engineHours`, `resaleValueCents` | machine status | wear affects resale/NAV | `machinery.ts#applyMachineWear:175-198`; `machinery-system.ts:159-260` | source-verified |
| Condition → hazard | n/a (engine) | — | `breakdownHazard` | hazard = 0.01 + 0.15×conditionFactor | `rollBreakdown` seeded | `outOfService`, `readyTick`, `partsStatus` | `MACHINE_BREAKDOWN` alert + `repair_machine` | downtime pauses work order | `machinery.ts#breakdownHazard:201-211`; `machinery-system.ts:204-248` | source-verified |
| Grounding | `activate_work_order` | activation entry | `machineGrounded` (<40) | returns `MACHINE_OUT_OF_SERVICE` | scheduler repeats verdict | `condition` | specific code with reason | none | `machinery.ts#machineGrounded:400-403`; `scheduler/machine-capability.ts:81-92` | source-verified |
| Fuel load | `refuel_tank` / `get_machinery_status` | machinery entries | `machineFuelBurnL` | fuel drawn only for machines with `fuelTankL` | machinery tick + scheduler | `fuelTankL` | low-reserve notice | fuel ledger | `machinery.ts#machineFuelBurnL:971`; `machinery-system.ts:183-203,253-258` | source-verified |
| Service alert | `schedule_maintenance` | machinery entry | `machineHoursUntilService <= 0` | none for hours-less header | observe pass | `lastServiceEngineHours` | service-due gate only | cost posted by schedule tool | `observe-alerts.ts:717-727`; `machinery.ts#machineHoursUntilService:155-163`; `equipment.json:914` | source-verified |

## Full trace

1. **Public tool / schema.** `get_machinery_status` (read-only), `schedule_maintenance`, `refuel_tank`, `repair_machine`; no tool directly calls `applyMachineWear`.
2. **Registration / availability.** Single entries; phase `M/A/E`; `availableToolsForState` applies no header-specific predicate.
3. **Dispatcher.** Standard validation/phase gating (`dispatcher.ts:881-1180`).
4. **Handler.** The machinery handler files call engine helpers; the wear pass is a TickSystem, not a tool handler (`machinery-system.ts:144-376`).
5. **Engine mutation.** `applyMachineWear` uses `hours × wearFactor × 0.1`, capped at 5 points, and writes through `withRecomputedResale` (`:175-198,286-298`); `breakdownHazard`/`rollBreakdown` gate failures; `machineGrounded` refuses <40. The pass iterates all fleet machines but finds an operating order **only for `order.machineId`** (`:159-166`), and the header is a separate machine record, so it sees `hours = 0` and returns unchanged (`:167`).
6. **Scheduler / Night.** `runScheduler` binds one machineId per order; `machine-capability.ts` checks grounding on that bound machine only; repair auto-resume exists (`scheduler.md#Carry-over`).
7. **Persisted state + invariants.** Condition, engineHours, fuelTankL, outOfService, readyTick survive ticks; `assertStateInvariants` checks non-negative money and machine id uniqueness.
8. **Observation / alert.** `MACHINE_BREAKDOWN` alert names `repair_machine` + `activate_work_order` (`observe-views.ts:2068-2099`); service alert only on hours threshold; no condition-band alert.
9. **Ledger / NAV.** Wear lowers `resaleValueCents` → NAV machinery bucket (`scoring.ts:461-462`); service/repair posts ledger entries.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-11 (header never wears/grounds on the combine-bound path), F-12 (no condition-based imminent-service alert). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**

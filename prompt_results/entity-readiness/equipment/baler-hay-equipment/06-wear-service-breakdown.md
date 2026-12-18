# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `get_machinery_status`, `schedule_maintenance` (order 47), `repair_machine` (repair registry order 46), `configure_machine`, `manage_shop`. | source-verified |
| Registration / availability | Tools registered once; `get_machinery_status` phase `*`; maintenance/repair M/A/E; no shadow entry. | source-verified |
| Handler | `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#machineWorkRateFactor`, `#machineGrounded`, `#machineHoursUntilService`, `#breakdownHazard`, `#machineMaintenanceCostCents`; `machinery-system.ts#createMachinerySystem` wear/breakdown pass; `#runScheduledMaintenance`. | source-verified |
| Engine mutation | Wear `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; `wearFactor = 4` freezing / `0.5` mild (`COLD_WEAR_MULTIPLIER`), plus fuel-quality uplift; condition recomputes resale via `withRecomputedResale`. | source-verified |
| Scheduler / Night caller | `machinery-system.ts#createMachinerySystem:308–510` maps each working machine (power unit **and** implement via `workingMachineId`), rolls `breakdownHazard`, sets `outOfService`/`readyTick`; `#runScheduledMaintenance` called on Night (line ~673). | source-verified |
| Persisted state / invariants | `machine.condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`; invariants bound condition 0..100 and money. | source-verified |
| Observation / alert | `SERVICE_DUE` notice names `schedule_maintenance`; `MACHINE_GROUNDED` names `repair_machine`/`schedule_maintenance`; status publishes `hoursUntilService`, `dueInKm`, `grounded`, `weatherWearDeltaPct`. | source-verified |
| Ledger / NAV | Wear posted as `repairs` debit via `postWorkOrderCosts`; scheduled maintenance posts exact `machineMaintenanceCostCents` (`repairs` debit / `cash` credit), floored at the NAV uplift so service cannot mint value. | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — condition, hours, service due, grounded state and enabling tools all observed; 100 h and 500 km clocks live.
- **Executed** ✅ — wear applied to the implement as well as the tractor; cold-season factor 4, mud/frost multipliers live; grounded machine pauses its work order and cannot progress (`machineWorkRateFactor` returns 0 below 40).
- **Effective** ✅ — breakdown hazard `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`, total capped 0.6 with neglect/cold uplift; a broken baler cannot bale until `readyTick`.
- **Observable / recoverable** ✅ — grounded/breakdown/service notices with enabling tools; repair auto-resumes the paused order via `repairResumeWorkOrderIds`.
- **Settled / durable / repeatable** ✅ — condition/resale recomputed from a stable `fullConditionValueCents` basis; service resets hour and km clocks; one posting per service.

## Evidence matrix

| Mechanic | Value | Source |
|---|---|---|
| Wear formula | min(5, h × wf × 0.1 × weather) | `machinery.ts#applyMachineWear:265–295` |
| Weather wear | mud 2.5, frozen 1.6, forced ×1.5 | `machinery.ts#weatherWearMultiplier:179–202` |
| Cold vs mild factor | 4 vs 0.5 | `machinery-system.ts:438–440`; `machinery.ts#COLD_WEAR_MULTIPLIER` |
| Service interval | 100 h / 500 km | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineHoursUntilService` |
| Breakdown hazard | min(.25, .01+.15·cf·hf), capped .6 | `machinery.ts#breakdownHazard:301–311`, `#machineBreakdownProbability` |
| Work-rate bands | 1 @ ≥70, 0.8–0.9 @ 40–69, 0 < 40 | `machinery.ts#machineWorkRateFactor:375–382`, `#GROUNDED_CONDITION = 40` |
| Service price floor | quote floored at NAV uplift | `machinery.ts#machineMaintenanceCostCents:253–262`; `machinery-system.ts#runScheduledMaintenance:2719–2723` |

Back to the [pack index](README.md).

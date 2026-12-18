# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_machine_status`, `schedule_maintenance`, `repair_machine`, `get_action_capacity` |
| Reachable | PASS | service due notice names `schedule_maintenance`; grounded/broken units cannot bind |
| Executed | PASS | `applyMachineWear`, `rollBreakdown`, `runScheduledMaintenance`, `machineCapabilityVerdict` |
| Effective | PASS | condition/resale and real acres sprayed fall with condition; `machineWorkRateFactor` reduces progress |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MACHINE_GROUNDED`, breakdown alerts naming `repair_machine` |
| Settled and durable | PASS | maintenance quote debits `repairs`/`cash`; once-keyed notices; invariants |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `schedule_maintenance` (`machinery.ts#machineryToolEntries`, order 47, phase `E`), `get_machine_status` (order 43), `repair_machine` (machinery-repair.ts, order 46).
- **Registration / availability:** service is due at `MACHINE_SERVICE_INTERVAL_HOURS = 100` or `MACHINE_SERVICE_DISTANCE_KM = 500` (`machineHoursUntilService`, machinery.ts 240–247; `machineServiceOverdue` in machinery-system).
- **Handler / engine:** `applyMachineWear` (machinery.ts, 265–295) adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + overload))` and routes through `withRecomputedResale`; cold-season `wearFactor = COLD_WEAR_MULTIPLIER (4)` versus 0.5 mild (machinery-system.ts, 438–440). `breakdownHazard` (machinery.ts, 301–311) = `min(.25, .01 + .15 × ((100-condition)/100) × min(1,hours/10))`; `machineBreakdownProbability` caps the uplifted total at 0.6 (317–335). `machineWorkRateFactor` (375–382) = 1 at ≥70, 0.8–0.9 at 40–69, 0 below `GROUNDED_CONDITION = 40`.
- **Scheduler/Night:** `machinery-system.ts#createMachinerySystem` rolls breakdowns and grounds mid-order units (lines 318–344, 476–509), runs `runScheduledMaintenance` at Night (673, 2680+), charges `machineMaintenanceCostCents` = condition-gain repair quote floored at NAV uplift (253–262), and posts one `repairs`/`cash` line (2763+).
- **Persistence/invariants:** condition, resale, engine hours, odometer, `readyTick`, `outOfService`; post-invoke invariants.
- **Observation:** `buildObservation` raises a `paused_operator` alert naming `repair_machine` and `activate_work_order` for breakdown recovery (`lat.md/tools.md`); `SERVICE_DUE` notice is state-derived.
- **Settlement:** wear/breakdown repairs post through the ledger once per job; `withRecomputedResale` keeps NAV consistent.

## Entity-specific checks

- The wear formula, cold multiplier, breakdown hazard/cap, service interval and work-rate bands match the prompt exactly.
- A condition drop below 40 grounds the sprayer and slows/stops real acres sprayed, which reduces pest control (the crop effect path is live in `agronomy.ts#fieldPestQuality`).
- Engine hours are null on the pull implement, but its field distance advances the 500 km service seam through the unconditional `applyMachineOdometer` (`machinery-system.ts`, 671, 2361–2386) — F-EQ-02 resolved.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).

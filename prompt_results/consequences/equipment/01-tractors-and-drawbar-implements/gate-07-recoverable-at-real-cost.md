# Gate 7 — Recoverable at real cost (tractors/tillage)

Service, calibration, repair, parts, cleanup-adjacent work, replacement and mitigation are reachable, bounded and charged once; repair never restores history or full value for free.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `schedule_maintenance`, `calibrate_equipment`, `repair_machine`, `manage_shop`, `lay_up_machine` / `draw_machine_from_layup`, contractor hire, replacement purchase | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Registration/availability predicate | Repair requires parts (stocked or ordered with `repairPartsDelayDays` lead, peak-season aware) and an open bay; downtime `repairDowntimeDays` holds capacity | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob` |
| Handler | `repairMachine` applies bounded `repairValueGainCents`; `repairNetNavCents` nets gain against cost so NAV cannot compound | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairValueGainCents`, `#repairNetNavCents` |
| Engine mutation | `dealerRepairQuoteCents` vs shop `repairQuoteCents` price the speed/parts trade-off; both post once via `completeRepairJob` | `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, `#repairQuoteCents` |
| Scheduler/Night caller | Paused orders resume via `autoResumeDecision` after `completeReadyRepairs`; retries cannot double-heal or double-charge | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`completeReadyRepairs`) |
| Persisted state | Wear history and residual condition survive repair; calibration clears only the debit, not the worn hours | `src/farmbench/engine/machinery.ts#repairMachine` |
| Observation/alert | Shop/repair alerts track job state (ordered -> in-bay -> complete) with parts/labour/downtime truth | `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob` |
| Recovery action | Winterize + lay-up in a serviceable shed reduces cold/storm loss and returns valid capacity via draw-from-layup; no phantom slot | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (lay-up seam) |
| Buyer/disposal gate | Post-repair sale prices post-repair condition and history, never as-new | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | One parts line, one labour line, one downtime cost; `completeRepairJob` and reflection-retry guards prevent double-posting | `src/farmbench/engine/shop.ts#completeRepairJob` |

MISSING — cleaning has no cost path (free or absent, gap F-T4); fire/spill/contamination
have no cleanup/remediation action at all (F-T1..F-T3), so that damage is unrecoverable
rather than recoverable-at-cost.

Verdict: **Partially functional**

Evidence class: source-verified

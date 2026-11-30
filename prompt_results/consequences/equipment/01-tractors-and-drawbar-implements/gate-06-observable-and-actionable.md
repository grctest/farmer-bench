# Gate 6 — Observable and actionable (tractors/tillage)

Service, calibration, fuel, grounded, breakdown, storm/cold and poor-tillage conditions disclose cause, severity, asset ids, deadlines and recovery tools in time to act.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_machinery_status`, work-order/field observations, `get_upkeep`, shop/repair status | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (committed-artifact tool surface) |
| Registration/availability predicate | Alerts derive from live clocks/ordinals/fuel, not cached labels | `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe-views.ts#machineHoursUntilService` |
| Handler | Machinery tick raises reserve (`FUEL_TANK_RESERVE_L`), cold-exposure and breakdown alerts at the point of effect | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Grounded threshold (`GROUNDED_CONDITION = 40`) warns at cond < 70 with high severity under 50 | `src/farmbench/engine/observe-alerts.ts` (grounded band), `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` |
| Scheduler/Night caller | Breakdown pause names the paused order, both gated units, downtime and `repair_machine` as enabling tool | `src/farmbench/engine/machinery.ts#rollBreakdown` |
| Persisted state | Tillage quality visible via `seedbedQuality`, compaction and residue on field status before planting windows close | `src/farmbench/engine/tillage-policy.ts#tillagePolicyFor` |
| Observation/alert | `calibrationKindsForMachine` scopes the due routine per machine, so the alert names the exact kind (`tyres` vs `cultivator_depth`) | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`, `#calibrateToolEntry` |
| Recovery action | Every alert carries an enabling tool (`repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `draw_machine_from_layup`) that resolves the named cause | `src/farmbench/tools/registry/structures.ts` (`draw_machine_from_layup` enabling reference) |
| Buyer/disposal gate | Pre-sale quotes (`machineSaleQuoteCents`) make the discount visible before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Shop jobs expose parts, labour, downtime and cost before posting | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob` |

MISSING — no alerts exist for dirty cooling surfaces, fuel contamination, spills or fire,
because no such state exists (gaps F-T1..F-T3); the agent cannot be warned about damage
it cannot see.

Verdict: **Fully functional** (for all implemented mechanics)

Evidence class: source-verified

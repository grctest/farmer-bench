# Stage 8 — Wear, service and breakdown (`flower_cutter`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Systems/tools | `machinery` and `scheduler` tick systems; `schedule_maintenance`, repair tools. |
| Engine | `applyMachineWear` persists hours and condition with capped wear and resale recompute (`machinery.ts:232-255`); 100 h service (`#MACHINE_SERVICE_INTERVAL_HOURS`, `:208`); `machineHoursUntilService` (`:213-220`); `breakdownHazard` (`:266-276`); Night roll with cap 0.6 (`machinery-system.ts:367-381`). |
| Scheduler/Night | Grounded/overdue machines paused (`machinery-system.ts:280-293`); `runScheduledMaintenance` debits the published fee (`:1724+`); alerts on breakdown. |
| State/invariants | Condition/hours/service clocks persisted; money bounded. |
| Observation/alert | Status publishes `hoursUntilService`, `grounded`, `outOfService`, `readyTick`; alerts name `repair_machine`. |
| Ledger/NAV | Service/repair post balanced `repairs`/`cash`; condition change changes resale once. |
| Symbols | `machinery.ts#applyMachineWear/#machineHoursUntilService/#breakdownHazard`; `machinery-system.ts#runScheduledMaintenance`. |

**Evidence matrix:** published wear/service/breakdown helpers have live Night callers — source-verified; 100 h clock counts down truthfully — source-verified (`machinery.ts:213-220`). No finding at this stage.

**Regressions:** positive — a cut at 95 engine hours reports 5 until service and a completed cut posts wear/hours; negative — a grounded cutter cannot be bound and its order pauses with `repair_machine`.

# Stage 11 — Observation, status and the next enabling tool

This stage checks that `buildObservation`/`runTick` disclose the driver's role, skill, CDL/exemption, wage, fatigue, hours, fuel, load status, queue position and blocked hauls, and that alerts name the exact gate that closed with an actionable next tool.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| `buildObservation` exposes role/skill/certifications/fatigue | source-verified | `engine/observe.ts:732-752`; `engine/observe-views.ts:1917-1935` | Pass |
| `qualifiedOperations` derived from live gates | source-verified | `engine/observe-views.ts:1932-1934` | Pass |
| Fuel reserve / low-reserve alert + `refuel` | source-verified | `engine/observe.ts:127-145,397`; `engine/machinery.ts:876-905` | Pass |
| Queue wait / queue idle cost in elevator tools | source-verified | `tools/registry/logistics.ts:586-587,602-604,836-839` | Pass |
| Wage, hours used, load weight, queue position, per-haul block reason | source-verified | `engine/observe.ts:732-752` (absent fields) | **Fail — LOG-009** |
| Alerts name enabling tools | source-verified | `engine/observe-alerts.ts#noticeEnablingTool`; `engine/labor.ts:156-165`; `tools/registry/logistics.ts:698` | Pass |

## Full trace

**Public tool/action + exact schema.** `get_observation` (read-only, `phase '*'`, mode `delta` supported via dispatcher routing — `lat.md/tool-plumbing`/`remediation-state.md`), `get_worker_performance`, `get_elevator_matrix`, `get_machine_status`, `get_action_capacity`, `get_task_queue`, `get_delegation_status`. Generated schemas cover `mode`, `workerId`, `lotId`, `machineId`, `focus` (source-verified).

**Registration / availability.** `observeToolEntries` and `observabilityToolEntries` spread first in `TOOL_REGISTRY` (`tools/registry.ts:114-116`); `get_observation({mode:'delta'})` routed in `runner/dispatcher.ts`. Read-only tools callable at night (`engine/clock.ts#PHASE_WINDOWS`, `runner/dispatcher.ts#invokeToolCore`).

**Handler.** `buildObservation` (`engine/observe.ts:1669-1690`) composes context and tail views including `fuel`, `workOrders`, `readiness.crew`, `capacity`, `cashFlow`, `notices`, `deadlines`, `opportunities`. `CrewReadinessObservation` (`engine/observe.ts:732-752`) supplies `workerId`, `role`, `skill`, `fatigue`, `certifications`, `spendLimitCents`, `qualifiedOperations`, `managerId`, `morale`, `performance`, `payAccruedCents`, `payrollOverdueDays`, `rampDaysRemaining`. `qualifiedOperations` is computed by calling `operatorQualifiedForOperation` for every work-order operation (`engine/observe-views.ts:1932-1934`), so the driver's CDL/skill/fatigue gating is reflected as a list of runnable operations.

**Engine mutation.** None (read-only view). `noticeEnablingTool` (`engine/observe-alerts.ts`) attaches enabling tools to notices; `buildDayPrompt` (`providers/prompt.ts`) preserves highest-severity alerts and enabling tools under truncation (committed-artifact: `lat.md/remediation-state.md:17-21`).

**Scheduler / Night caller.** Observation is rebuilt per provider round; `runTick` commits state then calls the observation pass (`engine/tick.ts:26,80-103`).

**Persisted state + invariants.** Observation derives from `WorkerState`, `workerSeams`, `MachineState.fuelTankL`, `workOrders`, `inventory`, `ledger`; arrays are code-unit ordered (`engine/observe.ts:1660-1667`) so they reach transcripts and hashes deterministically.

**Observation / alert.** Alerts name exact gates: `REGULATORY_BLOCK` (activation data has `reasons`, `distanceKm`, `exemptMiles`), `INSUFFICIENT_SKILL` (skill data), `FUEL_RESERVE_LOW` (`refuel`), `DELIVERY_DEFERRED` (`schedule_delivery` next day), `SLOT_REQUIRED` (`schedule_delivery`), `CRITICAL_TASK_REVIEW_FAILED` (`verify_task`), `PAYROLL_NOW` (`pay_payroll`). **Missing:** wage band, hours used today, load weight, queue position and a per-haul blocked reason in `readiness.crew`; CDL/exemption distance not shown (LOG-009).

**Ledger / NAV settlement.** N/A for the read path; `cashFlow` payable wall surfaces unpaid wages (`engine/finance/obligations-night.ts:77-103`) though NAV omits them (LOG-005).

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective **Partial (LOG-009)** · Observable **Partial (LOG-009)** · Settled N/A · Repeatable Not re-probed.

**Stage verdict: Partially functional.** The agent can see skill/CDL/fatigue, fuel and queue cost with enabling tools, but cannot read the driver's wage, hours, load weight, queue position or an exact per-haul block reason from the consolidated crew view.

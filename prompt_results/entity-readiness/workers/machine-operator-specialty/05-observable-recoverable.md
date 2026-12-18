# Gate 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Machine hours/condition/service/fuel observable | `tools/registry/machinery.ts` (`get_machine_status` description ~643; publishes `condition`, `engineHours`, `hoursUntilService` ~697, `fuelReserveL` ~736); `tools/registry/machinery-logistics.ts#...` (~579) | source-verified |
| Operator qualification observable | `observe.ts#CrewReadinessObservation.qualifiedOperations` built in `observe-views.ts:4744–4746` by calling `operatorQualifiedForOperation` for every operation; `specialty`, `fatigue`, `skill`, `noShowProb` published | source-verified |
| Capacity constraint explainable | `capacity.ts#capacityTruthView` with `governingConstraintForWorkOrder` kinds implement/tractor/crop-scope/fuel-buffer/crew/machine | source-verified |
| Specific, non-destructive refusals | `COLD_START_REFUSED`, `MACHINE_LAID_UP`, `FUEL_EMPTY`, `DUE_SERVICE`, `MACHINE_OUT_OF_SERVICE`, `IMPLEMENT_INCOMPATIBLE`, `OPERA...` with `enablingTool`; `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` registers them | source-verified |
| Paused-work recovery visible | `observe.ts#buildObservation` emits `paused_operator` alert naming `repair_machine` + `activate_work_order`; `scheduler/carry-over.ts#autoResumeDecision` and `resume_work_order` rebind a qualified operator | source-verified |
| Rejection leaves state unchanged | `registry-work-order-activation.ts` returns original state on failed verdict (~938); `labor-system` duty blocker emits `DUTY_UNAVAILABLE` with enabling tool (`workforce.ts:720–738`) | source-verified |
| Enabling-tool hints resolve | `engine/enabling-tool-aliases.ts#resolveEnablingTool`, `observe-alerts.ts#noticeEnablingTool`, `enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_observation`, `get_action_capacity`, `get_upkeep`, `get_machine_status`, `get_worker_performance`, `get_hire_market`, `get_work_orders`, `resume_work_order`, `activate_work_order`, `refuel`, `repair_machine`, `manage_work_windows`.
- **Registration / availability:** read tools phase `*`; scheduler lifecycle verbs registered in `registry/scheduler.ts` (activate 12, pause 13, cancel 14, resume 45).
- **Handler:** read handlers project engine helpers; mutation handlers return actionable `code` + `enablingTool` in `data`.
- **Engine mutation:** none on read; recovery mutations resume orders, refuel, repair, unlay.
- **Scheduler/Night caller:** `carry-over.ts#autoResumeDecision` on Night resume; `runScheduler` re-validates before resuming.
- **Persisted state/invariants:** notices use stable ids via `uniqueNoticeId`; observation slices bounded (`MAX_OBSERVED_OPPORTUNITIES`, notice cap).
- **Observation/alert:** `buildObservation` projects work orders, notices, deadlines, opportunities; `get_profit_levers` lists `hire_contractor` lever.
- **Ledger/NAV:** none for reads; recovery actions post through the normal handler→ledger paths.
- **Exact source symbols:** `buildObservation`, `CrewReadinessObservation`, `capacityTruthView`, `workWindowAlerts`, `autoResumeDecision`, `noticeEnablingTool`, `get_machine_status`.

## Assessment

**Pass.** The operator, machine and work-order states are disclosed with specific enabling tools, and guard refusals are non-destructive with retry paths. Caveat: the smoke/lightning gate is not disclosed at fresh dispatch (MO-07) — the agent sees the work-window read but the scheduler does not consult it on that path.

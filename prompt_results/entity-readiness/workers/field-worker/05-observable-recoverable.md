# Gate 5 — Observable and recoverable

**Verdict: Partial** [source-verified]. No runtime probe.

| Check | Current source reality | Symbol | Class |
|---|---|---|---|
| Worker state disclosed | Role, skill, ramp day, fatigue, hours, band wage, no-show risk, pay, injury on `CrewReadinessObservation` | `observe.ts:1766–1861,4626–4630` | source-verified |
| Pending soil tests / due day in observation | Absent from `buildObservation`; only `get_soil_report` | `observe.ts#buildObservation:4013+`; `tools/registry/observe.ts:945–1050` | source-verified — FW-03 |
| Capacity cause disclosed | Short hours visible; factor hidden | `scheduler/capacity.ts:353–371`; `tools/registry/scheduler.ts#get_action_capacity` | source-verified — FW-02 |
| Alerts name closed gate | Yes, via notices/enable tools (worker injury/quit, review hold, paused orders, water/infrastructure) | `labor-system.ts:968–982`; `observe-views.ts:4936`; `observe-alerts.ts` | source-verified |
| Rejection codes specific/non-destructive | Yes except one inverted enabling tool | `field-work.ts:1194–1213` | source-verified — FW-01 |
| Retry / recovery paths work | `rest_worker`, `hire_worker`, `train_worker`, `verify_task`, `reinstruct_task`, `delegate_work_order`, `get_soil_report`, `borrow_operating_line` all registered | stage 10–11 traces | source-verified |
| Per-assignment multiplier labels | Not explicit | `task-assignments.ts#PlannedChore` | source-verified — FW-04 |

See [stage-11](stage-11-observation-and-enabling-tool.md) and `findings-and-fixes.md`.

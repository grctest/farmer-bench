# Stage 3 — Scheduling cuts (flower seasonal-labor)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `set_worker_schedule`, `setStandingDuty`, `delegate_work_order`, `bindRunnableCropWorkOrder`; verify `workerSkillFactor`, `reserveHoursForState`, queueing, and that a qualified cutter is bound to the cut rather than a caller label.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries:33` (`set_worker_schedule`, `setStandingDuty`); `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (`delegate_work_order`); `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `worker_id`/`duty` aliases admitted; no cut action. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Worker id validated. |
| Handler | `src/farmbench/engine/workforce.ts#setStandingDuty:296`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` | source-verified | Duty/binding live. |
| Engine mutation | `src/farmbench/engine/workforce.ts#workerSkillFactor:1114`, `#reserveHoursForState:851`; `src/farmbench/engine/labor-system.ts#createLaborSystem:719`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394` | source-verified | Skill/capacity live generically; no cut settlement. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Work orders run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState:1426`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Duty bounds and capacity. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Queue visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Labor cash posts generically. |

## Positive path

Scheduling and qualification are real for supported work orders: `setStandingDuty:296` and `set_worker_schedule` assign duties, `workerSkillFactor:1114` and `reserveHoursForState:851` bind qualified workers against capacity, `bindRunnableCropWorkOrder:269` binds or queues, and `assertStandingDutiesState:1426` bounds the records.

## Negative / guard path

There is no flower cut to schedule: no cut operation exists in the registry (`TOOL_REGISTRY:578`) or fallback keys (`TOOL_ARG_KEYS_BY_NAME:226`), and `applyCropWorkOrderCompletion:2394` has only generic harvest settlement. `workerSkillFactor:1114` cannot change cut quality or speed because no cut work order consumes it. The "qualified cutter bound to the cut rather than a caller label" test is therefore vacuous — a generic binding path that never binds a cut is evidence of absence.

## Findings

- **FL-01 (Critical):** add a `cut_flower` work-order kind with a qualified-cutter binding at `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` and `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226`.
- **FL-04 (Critical):** consume `workerSkillFactor:1114` in the cut settlement so skill changes cut quality/speed.

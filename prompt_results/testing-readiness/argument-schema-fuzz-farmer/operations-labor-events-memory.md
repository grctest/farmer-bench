# Operations, machinery, labor, events, memory and clock

Administrative and session tools. Result: **partially functional** because `get_memory` rejects a benign `action` key (`FZ-05`).

Docs: [[tool-domains#Tool domains#Registry groups]], [[tools#Agent tools#Dispatcher sessions]], [[simulation#Simulation core#Phase clock]], [[runner-internals#Runner internals#Phase control and reflection]], [[error-model#Error model]].

## Sampled tools

| Tool | Registry | Argument surface |
| --- | --- | --- |
| `end_phase`, `end_day`, `reflect` | `clock.ts:11-136` | `reflect` boolean, `wake_in_days`/`wakeInDays` integer 1-30, `interrupt` `critical|none`; invalid values → `VALIDATION_ERROR` with the field |
| `open_incident`, `respond_to_incident`, `get_incident_status` | `emergency-response.ts:18-119` | `kind`/`incidentKind` from the playbook set; `incidentId`/`incident_id`, `action` |
| `arm_disaster_campaign` | `events.ts:243-364` | `campaignId` or `eventId`/`event_id`, `startDay` integer 1-365; for `eventId`, must be a future day and a catalog event |
| `get_memory`, `update_memory` | `memory.ts:355-511` | read query fields `section`, `entry_id`, `archive`, `cursor`, `limit`; patch via `parseMemoryPatch` |
| payroll/labor tools | `labor*.ts` | action-multiplexed; worker ids and hour/amount fields |
| machinery tools | `machinery*.ts` | machine/implement ids, configure bounds (`foundation-seams.ts#MACHINE_PHYSICS_BOUNDS`, `SPRAYER_BOUNDS`, `COMBINE_BOUNDS`) |
| `record_farm_plan` | `farm-plan.ts` | money fields safe integers; `amend` requires an existing plan (`PRECONDITION_FAILED`) |
| delegation tools | `delegation.ts` | worker/manager/task ids; `assign_report`, `verify_task`, `reinstruct_task` |

## `FZ-05` concrete outcome: `get_memory` rejects `action`

- `get_memory {action: 'recall', refs: [...]}` is handled: `parseMemoryRecallQuery` allows only `action` and `refs` (`memory.ts:287-310`).
- `get_memory {action: 'get'}` (or `'read'`) falls to `parseMemoryReadQuery(args)`, which rejects any field outside `section/entry_id/archive/cursor/limit` (`memory.ts:163-179`) and returns `MEMORY_SCHEMA_VIOLATION` with `{field:'action', reason:'field is not supported'}` (`:389-395`).
- `get_memory {}` returns the default page (cursor 0, limit 10).

## Outcomes by input class (source-determined)

- **No arguments**: `end_phase {}` is valid (the dispatcher advances); `get_memory {}` returns a default page; incident/respond tools return their domain `UNKNOWN_ID`/`VALIDATION_ERROR` for empty ids.
- **Wrong type on a validated key**: `end_phase {wake_in_days: "3"}` → `VALIDATION_ERROR` `{field:'wake_in_days'}` (`clock.ts:36-50`); `end_phase {reflect: 'yes'}` → `VALIDATION_ERROR` (`:26-35`). These are positive examples of explicit boundary checks.
- **Out-of-range**: `wake_in_days: 0` or `31` → `VALIDATION_ERROR`; note the tool advertises 1-30 but only values > 1 trigger a multi-day sleep (`parseSleepRequest`; [[simulation#Simulation core#Sleep and multi-day advance]]), so `1` is a normal single-phase advance.
- **Unknown enum**: `arm_disaster_campaign {eventId: 'nope', startDay: 5}` → `UNKNOWN_ID`; `open_incident {kind: 'meteor'}` → `UNKNOWN_ID`; `startDay` invalid → `VALIDATION_ERROR`.
- **Unknown id**: `respond_to_incident` → `UNKNOWN_ID` for an unknown incident, `VALIDATION_ERROR` for an action not in the playbook, `PRECONDITION_FAILED` for a repeated action or a contained incident (`emergency-response.ts:449-462`).
- **Oversized/invalid memory**: `update_memory` rejects over-limit sections/entries with `MEMORY_SECTION_FULL`/`MEMORY_SCHEMA_VIOLATION` before mutating (`memory.ts:443-469`); unknown refs return `UNKNOWN_ID` (`:431-442`); deleting more than three entries or an open reference without `confirmDelete` returns `CONFIRM_REQUIRED` (`:490-499`).
- **Phase misuse**: `end_phase` at night is admitted by the dispatcher; mutation tools in a non-interactive Night are rejected with `PHASE_NOT_ALLOWED` before the handler (`dispatcher.ts:1164-1184`).

## Notes

- The clock tools are the best example of hand-written argument validation in the tree: every optional field is type- and range-checked before use.
- Labor and machinery tools rely on handler guards and the shared numeric bounds in `foundation-seams.ts`; a wrong-typed id is still coerced by `stringArg` (`FZ-02`).

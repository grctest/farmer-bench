# Identity, role and reachability.

## Scope

Verify `WORKER_SPECIALTIES.machine_operator` is a distinct production specialty with `minSkill = 0.6` and description "Field and harvest machinery", that it is loadable and provider-visible, and that `manage_workforce` can hire or assign it. Check that the worker is a `WorkerState` with a unique ID and a specialty recorded on the worker seam (`WorkerSeamState`), that `workerAvailable` gates it, and that no alias collapses machine_operator into a generic field worker, a spray hand or a contractor. Confirm the role is reachable in the opening state without caller-forged qualifications or hidden prerequisites.

## Gate assessment — Exposed

| Stage | Surface | Evidence class | Result |
|---|---|---|---|
| 1 | `manage_workforce` (order 98.1, labor, M/A/E), `hire_worker` (order 335, `available: externalLaborAllowed`) | source-verified | Pass |
| 2 | Work-order create/activate tools; `machineCapabilityVerdict` shared verdict | source-verified | Pass |
| 3 | `SPECIALTY_FOR_OPERATION`, `operatorQualifiedForOperation`, `train_worker`, `manage_workforce action=certify` | source-verified | Pass |
| 4 | `assign_task`, `manage_workforce action=roster` (care only) | source-verified | Partial |
| 5 | `delegate_work_order`, `assign_report`, `verify_task`, `get_task_queue` | source-verified | Pass |
| 6 | `pay_payroll`, `hire_worker`, `fire_worker` | source-verified | Pass |
| 7 | `buy_ppe`, `manage_workforce`, `file_labour` | source-verified | Partial |
| 8 | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | source-verified | Pass |
| 9 | `schedule_maintenance`, `repair_machine` | source-verified | Pass |
| 10 | `refuel`, `lay_up_machine`, `unlay_machine`, `manage_work_windows` | source-verified | Pass |
| 11 | harvest work-order tools with `headerId` and settings | source-verified | Pass |
| 12 | `hire_contractor`, `quote_custom_job`, `accept_custom_job` | source-verified | Pass |
| 13 | All of the above | source-verified | Pass |

## Trace

- Surface is generated from `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) via
  `providerVisibleTools` and `exportToolSchemas`; `availableToolsForState`
  applies phase and `available`/`prerequisite` filters. No duplicate or shadow
  registrations were found for the machine-operator tool groups.
- Provider schemas come from `exportToolSchemas()`; arg normalization goes
  through `validateToolArgs`/`normalizeToolArgKeys` (`runner/tool-validation.ts`),
  so handler-side aliases (e.g. `workerId`/`worker_id`) resolve.
- `WORKER_SPECIALTIES.machine_operator` is a closed specialty (no alias collapses
  it into `spray_hand`, a generic field worker or `CONTRACTOR`).
- **Gap (F-09):** the schema/description does not name the earned
  `equipment_training` certificate that machine operations require.
- **Gap (F-05):** definition uses `label` not `description`.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: exposed (with documentation gaps F-05, F-09)

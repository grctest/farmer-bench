# Gate 01 — Exposed

Pass criteria: exactly one registry entry; correct phase/domain; provider-visible; the
exported schema admits every handler action, argument, alias and required alternative; no
placeholder or shadow registration.

| Tool / action | Registry | Phase / domain | Schema admits | Evidence |
|---|---|---|---|---|
| `hire_worker` | `tools/registry/labor.ts#laborToolEntries` (order 47) | M/A/E, `labor` | `role`, `skill`, `index`, `hourlyWageCents`, `shiftHours`, `workerId`, `workersComp`, `reliabilityScore`, `escalationContact`, `seasonPhase`, `certifications` | source-verified |
| `promote_worker` / `fire_worker` / `set_worker_schedule` / `rest_worker` | same registry (47.1..49) | M/A/E, `labor` | role, worker id, shiftHours, timeOffDays, housing | source-verified |
| `get_hire_market` | same registry (47.2) | `*`, read-only | `index`, `seasonPhase` | source-verified |
| `assign_task` | same registry (49.5) | M/A/E, `labor` | chore `kind`, `worker`, `hours`, `instruction`, `targetId`, `stopRule`, `managerId` | source-verified |
| `pay_payroll` | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` (49.9) | M/A/E | `amountCents` | source-verified |
| `set_workers_comp` | same registry (49.91) | M/A/E | worker + boolean | source-verified |
| `coach_worker` / `warn_worker` / `set_autonomy_policy` / `get_worker_performance` | `tools/registry/labor-performance.ts#laborPerformanceToolEntries` (49.51..49.54) | M/A/E | workerId, reviewThreshold, autoVerify | source-verified |
| `manage_workforce` | `tools/registry/workforce.ts#workforceToolEntries` | M/A/E | actions hire/roster/spray_duty/run_round/gaps/spend_limit/specialty/status/certify | source-verified |
| `train_worker` | `tools/registry/labor-training.ts#laborTrainingToolEntries` (95) | `*` | workerId, certification | source-verified |
| `delegate_work_order` / `verify_task` / `assign_report` / `get_org_chart` / `get_task_queue` | `tools/registry/delegation.ts#delegationToolEntries` (112..120.5) | M/A/E | workOrderId, workerId, managerId, taskId, outcome, reviewerId | source-verified |
| `soil_test` (field worker direct action) | `tools/registry/field-work.ts#fieldWorkToolEntries` (order 18) | `*`, `field_work` | `fieldId`, `zoneId`, `samplingMode`, `samplingConditions`, `workerId`, `worker_id` | source-verified |
| `scout_field` | `field-work.ts` (order 17) | M/A/E | fieldId, optional scouting fields | source-verified |

- `TOOL_REGISTRY` is a frozen name index (`TOOL_BY_NAME` throws on duplicate), so no shadow
  registration is possible (`source-verified`).
- Provider visibility is enforced by `providerVisibleTools` — every listed tool is a live
  handler with a real `invoke` (no placeholder flag) (`source-verified`).
- `availableToolsForState` hides the delegation tools until the first hire and gates
  `hire_worker` on `externalLaborAllowed(state)` (`source-verified`).
- **No finding** at this gate.

Verdict: **pass** (source-verified).

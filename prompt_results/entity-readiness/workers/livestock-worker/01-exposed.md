# Gate 01 — Exposed

Pass criteria: exactly one registry entry; correct phase/domain; provider-visible; the exported
schema admits every handler action, argument, alias and required alternative; no placeholder
or shadow registration.

| Tool / action | Registry | Phase / domain | Schema admits | Evidence |
|---|---|---|---|---|
| `hire_worker` | `tools/registry/labor.ts#laborToolEntries` (order ~47) | M/A/E, `labor`; gated by `externalLaborAllowed` | `role`, `skill`, `index`, `hourlyWageCents`, `shiftHours`, `workerId`, `workersComp`, `reliabilityScore`, `escalationContact`, `certifications` | source-verified |
| `assign_task` | `labor.ts` (order ~49.5) | M/A/E, `labor` | chore `kind` (incl. `night_check`/`lambing_watch`), `workerId`, `hours`, `instruction`, `targetId`, `stopRule`, `managerId`, `escalationContact` | source-verified |
| `pay_payroll` | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` (49.9) | M/A/E, `labor` | `amountCents` / `amount_cents` | source-verified |
| `coach_worker` / `warn_worker` / `set_autonomy_policy` / `get_worker_performance` | `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | M/A/E, `labor` | `workerId`, `reviewThreshold`, `autoVerify` | source-verified |
| `manage_workforce` | `tools/registry/workforce.ts#workforceToolEntries` | M/A/E, `labor` | actions `hire`, `roster`, `spray_duty`, `run_round`, `gaps`, `spend_limit`, `specialty`, `status`, `certify`; `task`, `herdId`, `assignees`, `intervalDays`, `dutyId`, `limitCents`, `specialty`, `certification` | source-verified |
| `verify_task` / `delegate_work_order` / `get_org_chart` / `get_task_queue` / `assign_report` | `tools/registry/delegation.ts#delegationToolEntries` | M/A/E, `labor` | `taskId`, `outcome`, `reviewerId`, `workOrderId`, `workerId`, `managerId` | source-verified |
| `train_worker` | `tools/registry/labor-training.ts#laborTrainingToolEntries` | `*` | `workerId`, `certification` | source-verified |
| `get_hire_market` | `tools/registry/labor.ts#laborToolEntries` | `*`, read-only | `index`, `seasonPhase` | source-verified |

- `TOOL_REGISTRY` is a frozen name index (duplicate names throw), so no shadow registration of
  the livestock-worker tools is possible (`source-verified`).
- `manage_workforce action=hire` reuses the `hire_worker` handler, so the wage gate and
  market draw are shared (`source-verified`).
- One drift: `manage_workforce action=roster` validates `isCareTask(task)`, admitting the full
  `CARE_TASKS` list rather than the documented 11 standing-duty tasks (LW-04).

Verdict: **pass with one schema-scope finding** (source-verified).

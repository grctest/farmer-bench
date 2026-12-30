# Gate — Exposed

**Verdict: pass (source-verified).** Every operator-facing action is a single registry entry with a generated closed schema, the right phase/domain and no shadow/placeholder registration. Detail in the stage documents.

## Evidence matrix

| Criterion | Evidence | Class | Result |
|---|---|---|---|
| Single registry entry | `hire_worker`, `fire_worker`, `set_worker_schedule`, `train_worker`, `manage_workforce`, `pay_payroll`, `pay_bonus`, `set_workers_comp`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`, `delegate_work_order`, `verify_task`, `activate_work_order`, `resume_work_order`, `assign_task`, `rest_worker`, `get_worker_exposure`, `get_hire_market` each occur once (registry scan; no duplicates) | source-verified | Pass |
| Correct phase/domain | Labor tools are phase `M/A/E`; read tools `*`; all under `domain: 'labor'` (scheduler/delegation where appropriate) | source-verified | Pass |
| Provider-visible + closed schema | generated from `input-schema-fallbacks.json`; exports expose all aliases and required alternatives | source-verified | Pass |
| Handler parity | each schema action maps to a handler in `laborToolEntries` / `laborPayrollToolEntries` / `laborPerformanceToolEntries` / `workforceToolEntries` / `delegationToolEntries` | source-verified | Pass |
| No shadow registration | registry name scan finds unique names, no placeholder | source-verified | Pass |

## Links

- [Stage 1](01-identity-and-hire.md) · [Stage 3](03-skills-certs-training.md) · [Stage 6](06-payroll-morale-retention.md) · [Stage 11](11-observation-and-recovery.md)


# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** All six reads are registered, phase-open and derived
from state. Write-side delegation tools unlock after a real hire through
`available` predicates, and the reads show no hierarchy the state lacks.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_org_chart` | order 114, `labor`, `*`, readOnly | delegation entry | none | - | reads seams | nodes + direct reports | - | `src/farmbench/tools/registry/delegation.ts:120` | source-verified |
| Exposed | `get_task_queue` | order 115, `*` | delegation entry | none | - | reads tasks | queue | - | `delegation.ts:136` | source-verified |
| Exposed | `get_delegation_status` | order 120.5, `delegation`, `*` | delegation entry | none | - | reads records + view | supervisors, tasks | - | `delegation.ts:330-374` | source-verified |
| Exposed | `get_worker_performance` | labor-performance group | `workerPerformanceReport` | none | - | seam | score, tier, morale, risk | - | `tools/registry/labor-performance.ts:111`; `worker-performance.ts:368-403` | source-verified |
| Exposed | `get_action_capacity` | scheduler group | `capacityResourcesForState` | none | - | reads fleet/payroll | slots, reserve | - | `scheduler/capacity.ts:362-410` | source-verified |
| Exposed | `get_observation` | order 0, `*` | observe | none | - | - | alerts, readiness | - | `observe.ts:315` | source-verified |
| Reachable | write tools after hire | `available: workers.some(employed)` | - | - | - | - | - | - | `delegation.ts:33-35, 73-75, 280-282` | source-verified |
| Observable | org truth | - | `orgChart`/`delegationView` | none | - | - | owner-only tree without hires | - | `engine/delegation.ts:109-143` | source-verified |

## Trace

- `orgChart` always emits the owner node and only then employed workers, with
  `managerFor` healing a stale manager to the owner
  (`delegation.ts:79-128`). `delegationView` derives both supervisors and the
  last 50 live tasks, and `get_delegation_status` plus `get_task_queue` read
  the same helper (`delegation.ts:131-143, 330-374`).
- `assign_report`, `verify_task`, `delegate_work_order` and the two-way
  message tools are gated on at least one employed worker (or external labour
  for delegation), so an owner-only farm cannot discover a write tool whose
  hierarchy does not exist (`delegation.ts:33-35, 73-75, 167, 194, 225, 252, 280-282`).
- `get_worker_performance` reports the rolling performance score, tier,
  morale band, resignation risk, reliability and bounded counts from the same
  seam the Night passes write (`worker-performance.ts:368-403`).
- `get_action_capacity` publishes the same crew/machine/truck derivation the
  scheduler consumes (`scheduler/capacity.ts:362-410`).

No hidden status tool was found; the only asymmetry is that spend authority
is visible through worker seams rather than a dedicated readout.

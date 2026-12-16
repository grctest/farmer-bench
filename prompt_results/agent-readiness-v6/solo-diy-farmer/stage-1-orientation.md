# Stage 1 - Orientation

Goal: a solo owner sees hours, fatigue, payable wall, queue state, resume conditions and next enabling tools without a crew view.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers` | committed-artifact |
| Reachable | pass | observe tools phase `'*'`; no crew required | source-verified (registry pattern) |
| Executed | pass | `ownerStatusPayload` reports workload, hours, slip rate, rest recommendation (`src/farmbench/engine/wellbeing-system.ts`) | committed-artifact |
| Effective | pass | `workforce.ts#workWindowLabourStatus` and `ownerHoursStatusForState` read the scheduler's owner-hours authority instead of re-deriving | committed-artifact |
| Observable / recoverable | pass | `crewHint` points at `hire_worker` but is advice only; solo-required tools stay available | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers`.
- Owner symbols: `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` (549), `src/farmbench/engine/labor-system.ts#ownerHoursStatusForState`.
- Mutation/ledger: none.

## Findings

None.

# Stage 1 — Orientation

Public tools: `get_org_chart`, `get_task_queue`, `get_delegation_status`,
`get_worker_performance`, `get_action_capacity`, `get_observation`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Night/scheduler | Persisted state | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_org_chart` (M/A/E+`*`) | `delegationToolEntries`, phase `*`, reads `orgChart` | `orgChart(state)` | n/a read | `workerSeams.managerId`, `labour.workers` | node list | none | `engine/delegation.ts#orgChart` | SV — pass |
| Exposed | `get_task_queue` | phase `*`; write partners gated on employed worker | filters `taskAssignments`, last 50 | n/a read | lifecycle tasks | status/supervisors | none | `registry/delegation.ts:136-158` | SV — pass, truncation H88-05 |
| Exposed | `get_delegation_status` | single entry `registry/delegation.ts:330`, domain `delegation`, `readOnly` | `delegationView` + `state.delegation.records` | n/a read | runner delegation records | supervisors, lifecycle tasks (last 50 via `delegationView`) | none | `engine/delegation.ts#delegationView:130-142` | SV — pass, single registration verified |
| Exposed | `get_worker_performance` | `laborPerformanceToolEntries:111`, phase `*` | `workerPerformanceReport` + `delegationQuality` + `failedReviewWithholdingCents` | Night writer is Stage 3/5 | `workerSeams` | score, tier, threshold, `failedReviewTaskIds`, enabling `verify_task` | withheld cents readout only | `engine/worker-performance.ts#workerPerformanceReport:330` | SV — pass |
| Reachable | write tools (`assign_report`, `verify_task`, blocker/clarification/refuse/reinstruct) | `available: state.labour?.workers.some(employed)` (`delegation.ts:33,73,167…`) | engine re-checks employment/role | — | — | hidden until first hire; descriptions name `hire_worker` | — | `tools/registry.ts#availableToolsForState:745-764` | SV — pass: reads do not imply a hierarchy; write-side unlock requires a real hire |
| Observable | `get_observation` owner capacity | `buildObservation` reads `ownerRecoveryGuidance` (`observe.ts:3549`) | `wellbeing-system.ts#ownerRecoveryGuidance:826` | scheduler reads `isOwnerUnavailable` | owner injury/lifecycle seams | alternatives incl. `rest_until_fit` | none | `engine/wellbeing-system.ts#isOwnerUnavailable:575` | SV — pass |

## Trace

Registry construction throws on duplicate tool names
(`registry.ts:640-650`), so the single `get_delegation_status` registration is
enforced structurally, not just by grep. `availableToolsForState` applies
phase, per-tool `available`, domain prerequisites, and the livestock-only set;
delegation write tools additionally require an employed worker. Reads
(`get_org_chart`/`get_task_queue`/`get_delegation_status`) have no such gate
and faithfully report an owner-only farm: `orgChart` emits only the
`W-owner` node when `state.labour` is absent/empty (`delegation.ts:108-127`).

`delegationView` caps tasks at the last 50 with no total/cursor
(`delegation.ts:138-141`); `get_task_queue` repeats the cap
(`registry/delegation.ts:151`). That is H88-05 (Low): arithmetic difference
between the capped readout and the uncapped `delegationQuality` denominator.

**Stage verdict: Fully functional with Low friction (H88-05).** Runtime
behaviour not re-probed.

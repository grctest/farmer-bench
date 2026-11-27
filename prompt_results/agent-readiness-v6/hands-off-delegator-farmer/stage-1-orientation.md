# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Hierarchy and review reads | get_org_chart, get_task_queue, get_delegation_status, get_worker_performance, get_action_capacity, get_observation | Each registered once: delegation.ts:120,136,330; labor-performance.ts; scheduler.ts:176; observe.ts:0 | `orgChart`/`delegationView` shared producers; `buildObservation` live in 3 modules | Night `advanceDelegationNight` | worker/task seams | readiness view publishes role, skill, fatigue | n/a | delegationToolEntries, laborPerformanceToolEntries | source-verified |
| Write tools gated on a hire | assign_report, set_autonomy_policy | Delegation/labor-performance groups; `availableToolsForState` prereq | `canSupervise`, `setAutonomyPolicy` | n/a | worker employment checked | hint on rejection | n/a | canSupervise, setAutonomyPolicy | source-verified |
| Spend authority visible | manage_workforce action=spend_limit | workforce.ts registry | `setSpendLimit`, `withinSpendAuthority` | scheduler/index.ts | worker seam | status readout | n/a | workforce.ts:825,917 | source-verified |

## Complete source trace

The six read tools are single registrations. `get_delegation_status` and `get_task_queue` both derive supervisors from `delegationView`, so they cannot disagree; `get_org_chart` uses `orgChart` which reads standing reports. Write-side tools are gated by the registry availability predicate on an employed worker. The `TOOL_REGISTRY` filter at registry.ts:200 is vestigial (D-03).

## Stage findings

- D-03: vestigial filter implies a shadow registration that no longer exists.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

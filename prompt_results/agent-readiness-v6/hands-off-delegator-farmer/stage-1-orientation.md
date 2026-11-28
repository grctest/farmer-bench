# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Org chart, task queue, delegation status, performance and capacity are readable | `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_observation` | Published in delegation/labor registries | n/a (read-only) | n/a | hierarchy + task seams | `buildObservation` | n/a | delegation.ts, labor-performance.ts | source-verified |
| Write-side tools unlock after a real hire | `promote_worker`, `assign_report` | gated on employment/foreman role | hierarchy mutated | n/a | org seam | enabling hints | n/a | delegation.ts#canSupervise | source-verified |
| Rankability reads do not reflect delegated reviews | n/a (read-only telemetry) | telemetry producer is verify checks | n/a | n/a | verification seam | n/a | ranking gate | rankability.ts#verificationRankabilityConsequence | source-verified |

## Complete source trace

Orientation reads expose supervisors, direct reports, review backlog, quality/reliability, spend authority and owner capacity; write-side delegation tools unlock only after a real hire and foreman role. However, the review telemetry that feeds rankability comes only from behind-the-machine checks (D-01), so the reads do not show a ranking consequence for delegated-task quality.

## Stage findings

- D-01: delegated review outcomes absent from rankability telemetry.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

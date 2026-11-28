# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Duties, audit rows, records and task queue are readable | `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation` | Published in w3/foundation/observability registries | n/a (read-only) | n/a | duty windows, audit rows | `buildObservation` | n/a | w3-read-tools.ts, foundation.ts | source-verified |
| Record checks consume raw log strings | n/a (check input) | `loggedActionsFor` from operations log | only at check evaluation | n/a | operations log entries | n/a | missing-record price | operations-log.ts:160-163 | source-verified |
| Enabling tools are disclosed | read tools | alerts name tools | n/a | n/a | n/a | `noticeEnablingTool` | n/a | observe-alerts.ts | source-verified |

## Complete source trace

Orientation reads are live and expose duty windows, chain-audit rows, records status, critical unreviewed tasks and enabling tools. Published duties are distinct from completed evidence. The record inputs that later feed verification checks are, however, raw free-text action strings (V-01), so an observed "clean" record can be a caller assertion rather than engine evidence.

## Stage findings

- V-01: record checks consume free-text log strings.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

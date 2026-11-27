# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Duty windows and evidence reads | get_lifecycle_duties, get_chain_audit, get_records_status, get_task_queue, get_observation | Registered once: w3-read-tools.ts (duties), foundation.ts:144, records.ts:55, delegation.ts:136, observe.ts:0 | Read-only; `buildObservation` live in 3 engine modules | None | No mutation | deadlines + enabling tools | n/a | w3ReadToolEntries, recordsToolEntries, delegationToolEntries | source-verified |
| Published duties vs completed evidence | get_lifecycle_duties vs get_chain_audit | Both read-only, phase `*` | `LIFECYCLE_CHAINS`/`allDuties` define windows; `chainAuditReport` summarizes rows | `chainSeasonStage` used by events.ts | chain seam validated by invariants | deadline list from `lifecycleChainNotices` | n/a | lifecycle-chains.ts:416,428, chain-audit.ts:37 | source-verified |
| Unreviewed critical tasks visible | get_task_queue | Single delegation entry | `delegationView` shared with get_delegation_status | Night `advanceDelegationNight` fails closed | task seam, `assertDelegationState` | priority alerts | n/a | delegation.ts:103,379 | source-verified |

## Complete source trace

The five orientation reads are single registrations and phase `*` where appropriate. `get_lifecycle_duties` is one of the seven published `w3ReadToolEntries` and reports chains, due windows and operator minutes; `get_chain_audit` is in `foundation.ts:144` while `record_chain_audit` lives in the same group. `get_task_queue` derives supervisors from `delegationView` shared with `get_delegation_status`, so the hierarchy read is consistent. What is missing is a single view that juxtaposes a due duty with its filed evidence; the agent must cross two tools.

## Stage findings

- No additional stage-specific finding beyond the ranked list.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

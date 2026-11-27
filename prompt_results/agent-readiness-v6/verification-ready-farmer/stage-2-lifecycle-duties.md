# Stage 2: lifecycle duties

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Execute duties with domain tools | husbandry_task, assign_task, domain actions | Registered in labor.ts/foundation.ts; no generic duty tool | Duty costs through `chainTimeCostMinutes` and domain handlers | Scheduler for work-order duties | operator minutes/cash on worker seam | alerts name enabling tool | ledger on paid duties | lifecycle-chains.ts:473, foundation.ts | source-verified |
| record_chain_audit validity | record_chain_audit | Accepts `chainId`/`dutyId` and `status=complete\|missing\|waived` | `recordChainAudit` persists bounded row | None | chain seam; invariant on bounds | n/a | n/a | chain-audit.ts:115, invariants.ts | source-verified |
| Night window notices | get_observation | `chainSeasonStage` and `lifecycleChainNotices` wired to events.ts | `createEventSystem` called by systems.ts | Night events | dedup by notice id | notices in observation | n/a | lifecycle-chains.ts:33,62, events.ts:290 | source-verified |

## Complete source trace

`LIFECYCLE_CHAINS` (lifecycle-chains.ts:416) and `allDuties` (:428) are live through foundation.ts, care.ts, events.ts and w3-read-tools.ts. There is deliberately no generic "do duty" tool: the agent must call the named domain action, e.g. `husbandry_task` or `assign_task`, which is correct per the prompt's warning. `recordChainAudit` validates the chain/duty pair before mutation (chain-audit.ts:115) and bounds are checked by the invariant hub. Night notices are produced by `createEventSystem` (systems.ts) and deduplicated by id.

## Stage findings

- V-03: command execution is not an auto-log producer.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

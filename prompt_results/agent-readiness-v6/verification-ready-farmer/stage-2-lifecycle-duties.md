# Stage 2: lifecycle duties

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Duty windows come from one chain table | `get_lifecycle_duties` | `LIFECYCLE_CHAINS`/`allDuties` published | n/a | Night notices via `lifecycleChainNotices` | chain duty state | notices | n/a | lifecycle-chains.ts | source-verified |
| Duties execute through named domain tools | `husbandry_task`, `assign_task`, domain actions | Registered in labor/foundation registries | operator-minute and cash costs posted | scheduler | work orders | enabling hints | ledger | foundation.ts, scheduler.ts | source-verified |
| `record_chain_audit` validates chain/duty pair | `record_chain_audit` | Validated before `recordChainAudit` | persists one bounded row | n/a | audit row | n/a | n/a | chain-audit.ts#recordChainAudit | source-verified |
| No generic duty-execution tool exists | tool registry | domain actions only | n/a | n/a | n/a | n/a | n/a | registry.ts#TOOL_REGISTRY | source-verified |

## Complete source trace

Duties are advertised with windows and costing (`chainTimeCostMinutes`), executed by the actual domain tools named by each duty (there is no generic duty tool), and surfaced as Night notices when the events system is enabled. `record_chain_audit` accepts only a valid chain/duty pair with `status=complete|missing|waived` and persists a bounded row. Automatic duty records exist for some production actions; the agent must still file manual rows where no auto path exists.

## Stage findings

- No new finding; V-04 is recorded at stage 3 for the read/write helper split.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

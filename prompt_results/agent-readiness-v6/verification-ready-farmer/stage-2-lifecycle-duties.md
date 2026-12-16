# Stage 2 — Lifecycle duties

**Verdict: partially functional.** Duties name real tools and costs, but evidence derivation ignores filed log rows and duty execution is a set of domain tools, not one uniform action.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `LIFECYCLE_CHAINS`, `allDuties`; every duty carries `toolNames` | source-verified |
| Reachable | pass | the named tools (`husbandry_task`, `assign_task`, domain actions) are registered; `record_chain_audit` validates chain/duty pairs | source-verified |
| Executed | pass | `recordChainAudit` rejects unknown chain/duty and evidence tools not in `duty.toolNames` | source-verified |
| Effective | partial | `dutyEvidenceFor` only checks completed work orders (`chain-audit.ts:104-118`); a filed operations-log row does not count despite the function's comment | source-verified |
| Observable | pass | `chainSeasonStage`, `lifecycleChainNotices` publish windows and notices | source-verified |
| Settled/durable | pass | operator-minute cost `chainTimeCostMinutes`; audit rows persist with year/day |

## Trace

- Tool: `record_chain_audit`, `get_lifecycle_duties`.
- Engine: `LIFECYCLE_CHAINS` (`lifecycle-chains.ts:424`), `allDuties` (436), `chainTimeCostMinutes` (481), `chainSeasonStage` (33), `lifecycleChainNotices` (62), `recordChainAudit` (`chain-audit.ts:117`).
- Engine mutation: bounded `chainAudit.records` with `lastAuditYearIndex/Day`.
- Scheduler/Night: duty windows are season-stage derived; notices in the events/observation path.
- Persisted state/invariants: `chainAudit` survives ticks; report takes the latest row per duty.
- Observation: notices with enabling tools.
- Ledger/NAV: duty costs are labour minutes; no direct cash posting in the audit row.

## Notes

There is no generic duty-execution tool, matching the prompt's expectation: the agent must call the domain tool. `recordChainAudit` cannot mark a duty complete without a matching completed work order, which is the right direction; the gap is that a manually filed log row (VR-5) is not considered evidence even though the code comment claims it is.

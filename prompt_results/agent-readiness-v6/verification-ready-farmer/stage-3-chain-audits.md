# Stage 3: chain audits

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Latest row per duty is reported | `get_chain_audit` | Read entry in foundation registry | n/a | n/a | audit seam | report rows | n/a | chain-audit.ts#chainAuditReport | source-verified |
| Manual rows persist with status | `record_chain_audit` | chain/duty validated | `recordChainAudit` writes one row | n/a | bounded audit rows | n/a | n/a | chain-audit.ts#recordChainAudit | source-verified |
| Missing/waived counts and dates exposed | `get_chain_audit` | report roll-up | n/a | n/a | n/a | counts in readout | n/a | chain-audit.ts | source-verified |
| Duplicate-id and record-cap handling | `record_chain_audit` | dedup by id | cap eviction in audit seam | n/a | invariants | n/a | n/a | chain-audit.ts, invariants-extra.ts | source-verified |

## Complete source trace

`record_chain_audit` persists a bounded row after validating the chain/duty pair; `get_chain_audit` reports the latest row per duty with missing/waived counts and dates. The production-action auto rows and manual rows share the same seam, so an agent should not assume a manual row overwrites an auto row (dedup is by id). The read and write helpers are both in the foundation registry but are distinct functions (V-04, Low).

## Stage findings

- V-04: chain-audit read/write helpers are split; no single aggregate helper.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

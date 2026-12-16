# Stage 3 — Chain audits

**Verdict: fully functional.** Rows are state-derived, bounded, deduplicated per day and reported latest-per-duty.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `record_chain_audit` (chainId, dutyId, status complete/missing/waived, optional evidenceTool/note) | source-verified |
| Reachable | pass | unknown chain/duty returns state unchanged | source-verified |
| Executed | pass | `recordChainAudit` derives status from state | source-verified |
| Effective | pass | `complete` only with a matching completed work order; `waived` requires a note; otherwise `missing` | source-verified |
| Observable | pass | `get_chain_audit` returns rows, records, summary, last audit year/day, `traceable` | source-verified |
| Settled/durable | pass | cap `MAX_CHAIN_AUDIT_RECORDS` (max(64, 2 × duties)); newest kept; same-day duplicate replaces in place | source-verified |

## Trace

- Tool: `record_chain_audit`, `get_chain_audit`.
- Engine: `recordChainAudit` (`chain-audit.ts:117`), `chainAuditReport` (41), `chainAuditTraceable` (97).
- Engine mutation: `chainAudit.records` sliced to the cap; `lastAuditYearIndex/Day`.
- Persisted state: `ChainAuditRecordState` with unique id `AUD-<year>-<day>-<dutyId>` via `uniqueId`.
- Observation: summary counts and `traceable` (`complete === total`).
- Ledger/NAV: traceability-gated residue tests and stewardship signals consume the report (`verificationFieldsFor`).
- Symbols: `ChainAuditRow`, `ChainAuditReport`.

## Notes

Caller `status: 'complete'` cannot overwrite missing evidence; caller `evidenceTool` is restricted to the duty's own tools. Waived rows are counted separately and break `traceable`. There is no double-count between a manual row and a production action: rows are latest-per-duty in the report.

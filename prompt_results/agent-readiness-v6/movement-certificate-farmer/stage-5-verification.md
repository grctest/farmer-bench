# Stage 5 - Verification

Do movement actions write chain-audit evidence consumed by `get_chain_audit`, annual audits and conduct scoring, and does any public verification action actually sample movement records rather than trusting a stored flag?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_chain_audit`, `record_chain_audit` registered |
| Reachable | Pass | reads / writes |
| Executed | Pass | movement action calls `recordChainAudit` |
| Effective | **Partial** | no action samples `herd.movements` |
| Observable/recoverable | Partial | audit rows visible, but movement evidence may not bind |
| Settled/durable | Pass | chainAudit records persisted |
| Repeatable | Pass | deterministic |

## Trace

- **Tool/schema:** `get_chain_audit`, `record_chain_audit`.
- **Registration/availability:** `foundation.ts#foundationToolEntries` (`get_chain_audit` at `:1107`, `record_chain_audit` at `:1110`).
- **Handler:** `chainAuditReport(state)`; `recordChainAudit(state, ...)`.
- **Engine mutation:** appends a `chainAudit.records` row.
- **Scheduler/Night caller:** annual audit/conduct consume the report.
- **Persisted state/invariants:** `state.chainAudit.records`.
- **Observation/alert:** verification fields in observation.
- **Ledger/NAV:** clean-audit credit capped at 5,000 cents.
- **Source symbols:** `src/farmbench/engine/chain-audit.ts#chainAuditReport` (`:41-91`), `#recordChainAudit` (`:117`), `#dutyEvidenceFor` (`:101-114`); `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#verificationFieldsFor` (`:846-913`).
- **Evidence class:** source-verified (MV-02 confirmed).

## Assessment

Partial (MV-02). `chainAuditReport` reads only `chainAudit.records` and lifecycle duty definitions - never `herd.movements`. `verificationFieldsFor` consumes `chainAuditReport` plus operations-log coverage and verification outcomes, again with no movement sampling. Worse, `dutyEvidenceFor` recognises only completed **work orders**, so a `movement` action that calls `recordChainAudit` with `status:'complete'` can still be stored as `missing` unless a matching work order exists (`chain-audit.ts:109-113,139-146`). The audit therefore trusts a stored/stated status rather than sampling the movement ledger the persona's whole edge depends on.

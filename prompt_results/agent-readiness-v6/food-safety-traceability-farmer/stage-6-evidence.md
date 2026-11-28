# Stage 6 — Evidence

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`record_chain_audit`, `get_chain_audit`, `verify_field`, `file_log_entry`; records validated against real duties, missing evidence priced/surfaced, audit credit reaching an outcome.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | chain-audit/verification tools registered once. | source-verified |
| Reachable | duties and completed work required. | source-verified |
| Executed | `evaluateVerificationCheck` consumes persisted work/log evidence. | source-verified |
| Effective | missing-record rework priced; audit credit affects scoring. | source-verified |
| Observable/recoverable | incomplete evidence surfaced as findings. | source-verified |
| Settled/durable | outcomes persist; `assertOperationsLogState`. | source-verified |
| Repeatable/economical | second audit reads same evidence. | source-verified |

## Complete trace
- **Tool/action and schema:** `record_chain_audit`, `get_chain_audit`, `verify_field`, `file_log_entry`.
- **Handler:** `chain-audit.ts#recordChainAudit`; `verification.ts#evaluateVerificationCheck`.
- **Engine mutation:** writes audit/verification outcome; no cash unless priced rework.
- **Scheduler/Night caller:** scheduler verification variants.
- **Persisted state/invariants:** `assertOperationsLogState` bounds entries.
- **Observation/alert:** missing-evidence findings in observation.
- **Ledger/NAV:** `cleanAuditCreditCents` folds credit into scoring.
- Exact symbols: src/farmbench/engine/chain-audit.ts#recordChainAudit; src/farmbench/engine/verification.ts#evaluateVerificationCheck / #cleanAuditCreditCents; src/farmbench/engine/lifecycle-chains.ts#allDuties; src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder.

## Positive path
Complete a duty and audit it; assert clean credit reaches scoring.

## Negative / guard path
Audit with missing log evidence; assert rework cost and no credit.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).

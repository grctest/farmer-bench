# Stage 5 — Verification

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status`; checks consume persisted work/log evidence, missing-record rework priced, duties validated against registry, clean-audit credit reaches a result.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | verification/audit tools registered once. | source-verified |
| Reachable | requires duties/completed work. | source-verified |
| Executed | `evaluateVerificationCheck` consumes persisted evidence. | source-verified |
| Effective | rework priced; `cleanAuditCreditCents` affects scoring. | source-verified |
| Observable/recoverable | findings surfaced by check. | source-verified |
| Settled/durable | outcomes persist; invariants hold. | source-verified |
| Repeatable/economical | repeat check reads same evidence. | source-verified |

## Complete trace
- **Tool/action and schema:** `verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status`.
- **Handler:** `verification.ts#evaluateVerificationCheck` / `#recordVerificationOutcome`.
- **Engine mutation:** writes verification/audit outcome.
- **Scheduler/Night caller:** scheduler verification variants.
- **Persisted state/invariants:** `assertOperationsLogState`.
- **Observation/alert:** missing-evidence findings.
- **Ledger/NAV:** credit via `cleanAuditCreditCents`.
- Exact symbols: src/farmbench/engine/verification.ts#evaluateVerificationCheck / #recordVerificationOutcome / #verificationFieldsFor / #cleanAuditCreditCents; src/farmbench/engine/chain-audit.ts#recordChainAudit; src/farmbench/engine/lifecycle-chains.ts#allDuties / #chainTimeCostMinutes.

## Positive path
Complete a duty and verify; assert clean credit reaches scoring.

## Negative / guard path
Verify with missing log evidence; assert priced rework and no credit.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).

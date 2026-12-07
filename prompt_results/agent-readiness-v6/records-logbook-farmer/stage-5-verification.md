# Stage 5 — Verification

`verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status`: checks
consume persisted work/log evidence, missing-record rework is priced, duties validate
against the published registry, clean-audit credit affects a real result.

## Tools / symbols

- `src/farmbench/engine/verification.ts#evaluateVerificationCheck`,
  `#recordVerificationOutcome`, `#verificationFieldsFor`, `#cleanAuditCreditCents`
- `src/farmbench/engine/chain-audit.ts#recordChainAudit`
- `src/farmbench/engine/lifecycle-chains.ts#allDuties`
- `src/farmbench/engine/operations-log.ts#missingRecordCostCents` (49-56)

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | verify/chain-audit tools registered | source-verified |
| Reachable | requires duties/work on record | source-verified |
| Executed | `recordChainAudit` validates duties from `allDuties` | source-verified |
| Effective | clean-audit credit flows to scoring via `cleanAuditCreditCents` | source-verified |
| Observable | `get_chain_audit` shows status | source-verified |
| Settled/durable | outcome persisted, bounded | source-verified |
| Repeatable | rework cost capped at 5000c | source-verified |

## Trace

- **Missing-record pricing:** `missingRecordCostCents` = min(findings,2) × 2h × 1500c,
  capped 5000c (`operations-log.ts:27-56`).
- **Duty validation:** chain audit reads the published duty registry, not caller labels.
- **Clean-audit credit:** `cleanAuditCreditCents` is consumed by `scoreFarmRun` (see stage 7).
- **Evidence inputs:** persisted operations-log entries and completed work orders.

## Assessment

**Functional (source).** Verification consumes persisted evidence, prices missing records
within a cap, and routes clean-audit credit to scoring.

# Stage 5 - Verification

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status` |
| Reachable | Pass |
| Executed | Pass (source) - checks consume persisted work/log evidence |
| Effective | Pass (source) - missing records are priced |
| Observable/recoverable | Pass - audit readiness fields |
| Settled/durable | Pass (source) - outcomes persist |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Verification evaluates persisted evidence | `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#verificationFieldsFor` | SV |
| Missing-record findings are counted and priced | `src/farmbench/tools/registry/scheduler-verification.ts#missingRecordFindings`, `#priceMissingRecord` | SV |
| Rework constants: 1,500 c/h, 2 h, 5,000 cap | `src/farmbench/engine/operations-log.ts#MISSING_RECORD_LABOUR_CENTS_PER_HOUR`, `#MISSING_RECORD_REWORK_HOURS`, `#MAX_MISSING_RECORD_COST_CENTS` | SV |
| Clean audit credit capped 5,000 | `src/farmbench/engine/verification.ts#cleanAuditCreditCents`, `#CLEAN_AUDIT_CREDIT_CENTS` | SV |
| Chain duties validate against the registry | `src/farmbench/engine/chain-audit.ts#recordChainAudit`; `src/farmbench/engine/lifecycle-chains.ts#allDuties` | SV |

## Trace

- Tools: verify/audit.
- Availability: completed field work or chain duty.
- Handler mutation: outcome rows, log pricing.
- Night: verification hooks.
- Persisted state: bounded outcomes.
- Observation: audit readiness.
- Ledger/NAV: rework cost; credit.
- Rejection/recovery: fix records and re-run.

## Notes

A hand-typed action cannot clear a record check when state is available.

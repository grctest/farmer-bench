# Stage 6 - Evidence

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `record_chain_audit`, `get_chain_audit`, `verify_field`, `file_log_entry` |
| Reachable | Pass |
| Executed | Pass (source) - checks consume persisted evidence |
| Effective | Pass (source) - clean-audit credit only when every gate is clean |
| Observable/recoverable | Pass - missing records priced |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Chain audit report and record | `src/farmbench/engine/chain-audit.ts#chainAuditReport`, `#recordChainAudit` | SV |
| Verification evaluates persisted outcomes | `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#verificationFieldsFor` | SV |
| Clean audit credit is capped at 5,000 cents | `#cleanAuditCreditCents`, `#CLEAN_AUDIT_CREDIT_CENTS` | SV |
| Operations log is bounded at 120 | `src/farmbench/engine/operations-log.ts#MAX_OPERATIONS_LOG_ENTRIES` | SV |
| Ordinary completion logging | `#recordCompletedWorkOrder` | SV |

## Trace

- Tools: audit/verify/log.
- Availability: field work or chain duty.
- Handler mutation: audit rows, log entries.
- Night: completion hooks.
- Persisted state: bounded logs and audit outcomes.
- Observation: records status.
- Ledger/NAV: clean-audit credit (NAV bucket/cash path).
- Rejection/recovery: missing evidence is a priced finding.

## Notes

`recordChainAudit` validates duties against the published registry, so a hand-written duty cannot clear a check.

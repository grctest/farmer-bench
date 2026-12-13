# Stage 6 - Pricing and reputation

Verdict: **Partially functional.** The 5,000c credit is exact and not caller-adjustable, but the recovery path to earn it is broken.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Clean-audit credit is exactly 5,000c | `verification.ts#CLEAN_AUDIT_CREDIT_CENTS:691`, `#cleanAuditCreditCents:915-918` | source-verified |
| Credit requires every gate clean | `verificationFieldsFor#auditReady:904-912` (no missing records, no open issue, all current outcomes PASS, coverage 100, chain traceable, at least one outcome) | source-verified |
| ISSUE_FOUND pays nothing | `auditReady` requires every finding PASS | source-verified |
| Credit is not caller-adjustable | computed inside `recordVerificationOutcome` from state; no amount arg in the tool schema | source-verified |
| Standing/buyer reputation cannot override a failed check | `cleanAuditCreditCents` reads no reputation | source-verified |
| An issue cannot be cleared in-year | see VER-02 | source-verified |
| Credit is once per run | see VER-04 | source-verified |

## Trace

Outcome -> `recordVerificationOutcome` -> `cleanAuditCreditCents` -> if 5,000 and previously 0 and not settled -> ledger post (cash debit / other income credit) -> `creditSettlementYearIndex`.

## Notes

- There is no fee charged by `verify_field` itself; the cost of a failed check is the downstream pricing.
- The economic value of the credit is small relative to the costs a failed check can trigger (5% bin dock, 5,000c calibration fee).

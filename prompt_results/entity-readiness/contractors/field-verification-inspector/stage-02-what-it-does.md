# Stage 2 - What it actually does versus what it only records

Verdict: **Partially functional.** Checks compute real outcomes and price downstream effects, but the outcome cannot clear an open issue.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Outcome computed from effect data, condition, skill, readings | `verification.ts#evaluateVerificationCheck:264-588` | source-verified |
| Outcome persisted with a stable key | `#verificationKey:694-701`, `#recordVerificationOutcome:757-785` | source-verified |
| ISSUE_FOUND prices downstream effects | `registry/scheduler.ts` downstream branch (`VERIFY_RESEED`, `SPRAY_DRIFT_RECORD`, `FEED_RATION_CORRECTION`, `BIN_SPOILAGE_RESPONSE`, `CALIBRATION_FIX`, `MISSING_RECORD_REFILE`) | source-verified |
| Clean credit gated on all gates | `#cleanAuditCreditCents:915-918`; `#verificationFieldsFor:846-913` | source-verified |
| Credit posts through the ledger | `recordVerificationOutcome:805-837` (`postLedgerEntry` cash/other_income) | source-verified |
| ISSUE cannot clear without `reworkComplete` | `verificationFieldsFor:875-886`; no writer (VER-02) | source-verified |
| A stored PASS/ISSUE label alone is not the service | downstream charges and credit depend on it | source-verified |

## Trace

`verify_field` -> evidence from state -> `evaluateVerificationCheck` -> downstream pricing -> `recordVerificationOutcome` -> `cleanAuditCreditCents` -> optional ledger post -> observation via `verificationFieldsFor`.

## Notes

- The service is more than a record: it charges, docks inventory and can pay a credit.
- The recovery gap (VER-02) makes the "clean" condition one-way.

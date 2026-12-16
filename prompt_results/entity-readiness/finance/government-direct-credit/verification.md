# Verification and limits — government direct credit

## Checked

- `src/farmbench/engine/credit.ts` (`creditDecision`, `creditProductAvailable`, `CREDIT_PRODUCT_CAPS_CENTS`, denial prefixes, `hasPendingCreditDisbursement`), `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`, `src/farmbench/tools/registry/finance-credit.ts` (`request_credit`, `record_credit_denial`, `file_lender_package`), `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes GOV-01..GOV-05 (cross-checked) |

## Confidence

High on the denial/evidence/cap gates; medium on GOV-B intent; low on economics.

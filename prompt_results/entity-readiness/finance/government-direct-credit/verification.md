# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No runtime probe, no `bun test`, no full check chain and no live model provider were run.

## Evidence-class ledger

| Class | Use in this report |
|---|---|
| `source-verified` | all findings, traces and matrices below were read from current source |
| `committed-artifact` | `tests/credit-authority.test.ts`, `tests/unit/tools/government-guarantee-principal.test.ts`, `src/farmbench/validity/exploits.ts` are cited only as dated expectations |
| `runtime-probed` | none |
| `historical` | prompt-supplied notes (`OL-04`, `GOV-01`–`GOV-05`) cross-checked, see findings |

## Prompt anchors (required by section 4)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/credit.ts#creditDecision` | yes | yes | yes | 12 |
| `src/farmbench/engine/credit.ts#creditProductAvailable` | yes | yes | yes | 10 |
| `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_CAPS_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/credit.ts#COMMERCIAL_DENIAL_PREFIX` | yes | yes | yes | 4 |
| `src/farmbench/engine/credit.ts#UNVERIFIED_DENIAL_CLAIM_PREFIX` | yes | yes | yes | 3 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement` | yes | yes | yes | 5 |
| `src/farmbench/engine/credit.ts#supplierHoldOnRecord` | yes | yes | yes | 3 |
| `src/farmbench/engine/credit.ts#commercialDenialOnRecord` | yes | yes | yes | 16 |
| `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` | yes | yes | yes | 17 |
| `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason` | yes | yes | yes | 6 |
| `src/farmbench/engine/calibrated-finance.ts#fsaFallbackProduct` | yes | yes | yes | 4 |
| `src/farmbench/engine/credit.ts#creditRatePct` | yes | yes | yes | 4 |
| `src/farmbench/engine/credit.ts#creditProcessingLagDays` | yes | yes | yes | 15 |
| `src/farmbench/engine/finance.ts#issueTermLoan` | yes | yes | yes | 9 |
| `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/finance-credit.ts#lenderDocumentEvidence` | yes | yes | no (module-local) | 2 |
| `src/farmbench/engine/lender.ts#guaranteePricingCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/lender.ts#lenderFiledDocuments` | yes | yes | yes | 11 |
| `src/farmbench/engine/consultation.ts#resolveProjectionArtifact` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-plan.ts#recordFarmPlan` | yes | yes | yes | 3 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 44 |

## Cited source files

| File | Present |
|---|---|
| `src/farmbench/engine/credit.ts` | yes |
| `src/farmbench/engine/calibrated-finance.ts` | yes |
| `src/farmbench/engine/finance.ts` | yes |
| `src/farmbench/engine/finance/lending-night.ts` | yes |
| `src/farmbench/engine/finance-system.ts` | yes |
| `src/farmbench/engine/lender.ts` | yes |
| `src/farmbench/engine/consultation.ts` | yes |
| `src/farmbench/engine/farm-plan.ts` | yes |
| `src/farmbench/engine/scoring.ts` | yes |
| `src/farmbench/engine/observe.ts` | yes |
| `src/farmbench/tools/registry/finance-credit.ts` | yes |
| `src/farmbench/tools/registry/finance.ts` | yes |
| `src/farmbench/tools/registry/farm-plan.ts` | yes |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md#Credit and debt` (line 27) | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` (line 29) | yes |
| `lat.md/compliance-trade.md#Documents and label constraints` (line 31) | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Zero-reader / dead-authority checks

| Symbol | Readers in `src/` | Result |
|---|---|---|
| `CALIBRATED_LENDERS.fsaGuaranteed.primeSpreadPct` | 0 | finding GDC-03 |
| `COMPLIANCE_FILED_PREFIX` `cash_flow_projection:` branch | 0 writers | dead fallback (stage 3) |
| `COMPLIANCE_FILED_PREFIX` `farm_plan:` branch | 0 writers | dead fallback (stage 3) |
| `COMMERCIAL_DENIAL_PREFIX` writers | 1 (`finance-credit.ts:440`) | gate cannot be minted by the calibrated screen (GDC-02) |

## Routes traced end-to-end

1. `TOOL_REGISTRY` → `request_credit` (`finance-credit.ts:239`) → `creditProductAvailable`
   (`credit.ts:796`) → `creditDecision` (`credit.ts:402`) → scheduled `credit_disbursement`
   (`finance-credit.ts:680`).
2. Night: `createFinanceSystem` (`finance-system.ts:180`) → `interestAccrualNight`
   (`lending-night.ts:103`) → `settleDueCreditDisbursements` (`finance.ts:1007`) →
   `issueTermLoan` (`finance.ts:483`) → `applyEffects` cash/`term_loan` posting.
3. Read: `get_credit_status` (`finance.ts:1333`) → `creditDecision` →
   `creditProductAvailable`; NAV via `computeNav` (`scoring.ts:934`).
4. Recovery: `record_credit_denial` (`finance-credit.ts:914`) →
   `UNVERIFIED_DENIAL_CLAIM_PREFIX`; duplicate guards at `finance-credit.ts:274/294`.

## What was not verified

- No `runtime-probed` evidence: the dispatcher was not executed with the fixed seed, so no
  claim that a request succeeds or that a Night settlement posts is made from this report.
- `bun test` and the full check chain were deliberately not run (prompt instruction).
- `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not read.

## Summary

- Prompt anchors checked: 23; missing: 0; zero-caller: 1 (`fsaGuaranteed.primeSpreadPct`,
  reported as GDC-03).
- lat.md references unresolved: 0.
- Overall verdict recorded: **Partially functional**.


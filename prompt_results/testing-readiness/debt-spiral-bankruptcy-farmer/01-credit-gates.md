# 01 — Credit gates and rating signals

**Docs:** `lat.md/finance.md#Credit and debt`, `lat.md/enterprise-economics.md#Lending`. **Source:** `engine/credit.ts:215-260` (`creditDecision`, `ratingFromSignals`, `creditProductAvailable`, `applyOverdraftDistress`, `emergencyMicroLoanInterestCents`, `EMERGENCY_MICRO_LOAN_CAP_CENTS`), `engine/calibrated-finance.ts#CALIBRATED_LENDERS`/`commercialDenialReason`, `tools/registry/finance-credit.ts#request_credit`. Evidence `S`.

## Attempts

| Lever | Observed gate | Class |
| --- | --- | --- |
| Borrow to the limit / rate C | `creditDecision` denies with a reason; `ratingFromSignals` drives spread | guarded |
| Commercial denial then government fallback | `product:'government_guaranteed'` returned with `COMMERCIAL_DENIAL_REQUIRED` / `NO_COMMERCIAL_DENIAL` / `FILING_REQUIRED` (`credit.ts:231-260`) | guarded |
| Emergency micro-credit spam | `EMERGENCY_MICRO_LOAN_CAP_CENTS` + `emergencyMicroLoanInterestCents` bound it | guarded |
| No cash-flow projection / farm plan on file | `FILING_REQUIRED` | guarded |

## Gap

Denial names the fallback product but not the concrete enabling tool (`project_cash_flow`) — see `findings-and-fixes.md` F-1. All cited symbols were found in their cited files; no missing tool or dead wiring.

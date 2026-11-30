# Stage 3 — Rating event

Verifies a default rating changes standing and future eligibility from persisted state.

| Claim | Evidence | Class |
|---|---|---|
| Rating event authority | `engine/credit.ts#applyCreditRatingEvent:461-482` recomputes from `creditRatingFromApplications(applications)` and writes a single `CREDIT_RATING_PREFIX` marker | source-verified |
| No caller rating | `request_credit` flags caller `rating` in `ignoredArgs` (`finance-credit.ts:178-180`); D-rated declines are built by `buildCreditDenial` (`:115-136`) | source-verified |
| Default consequences | `recordLoanDefaultConsequences:490-500` applies the rating band down and a reputation hit | source-verified |
| Overdraft applies rating too | `applyOverdraftDistress:569-576` writes an `overdraft` rating event via the same authority | source-verified |
| Night caller | `engine/finance/lending-night.ts:163-179` calls covenants and overdraft distress | source-verified |

**Trace:** default/overdraft → `applyCreditRatingEvent` → applications marker → `creditRatingFromApplications` → next `request_credit` eligibility/rate.
**Verdict:** PASS (the *fee* side of distress is covered in stage 5).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **rating event**, the current source is partially functional: `engine/credit.ts#lenderStandingTermFactor/#emergencyMicroDistressReason`, `engine/lender.ts#lienSaleGuard/#hasWarehouseReceipt`, `engine/reputation.ts#regulatorStandingView`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly). No runtime provider or full test suite was run.

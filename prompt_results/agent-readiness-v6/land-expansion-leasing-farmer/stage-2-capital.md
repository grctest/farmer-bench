# Stage 2 — Capital

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `request_credit`, `borrow_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien`, `file_lender_package` — one entry each (source-verified) |
| Reachable | Pass | Catalog term products, prerequisites (commercial denial for government_direct), cash/credit binding authority (source-verified) |
| Executed | Pass | `creditDecision` (`credit.ts:215`) and `issueTermLoan` (`finance.ts:370`) live from `finance-credit.ts`; Night disbursement via `finance-system.ts` (source-verified) |
| Effective | Pass | `creditRatingFromApplications` authoritative; caller `rating`/`primePct` echoed in `ignoredArgs` (`finance-credit.ts:177-194`) (source-verified) |
| Observable/recoverable | Pass | `UNAUTHORIZED_BINDING`, denial codes and `enablingTool` (source-verified) |
| Settled/durable | Pass | `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight` in fixed order (`finance-system.ts:105-147`) (source-verified) |
| Repeatable/economical | Pass | `checkLenderCovenants`/`borrowingBaseFromState`/`lienSaleGuard` live (source-verified) |

## Trace

`creditDecision` validates product and amount, derives rating from applications and enforces product prerequisites; `creditRateBps` (`credit.ts:677`) is engine-derived. `request_credit` explicitly ignores caller `rating` and `primePct`. `lienSaleGuard` (`lender.ts:661`) is called from `sell_land` and crop/livestock sale outlets, so collateral cannot be sold while pledged. Night order in `createFinanceSystem` (`finance-system.ts:89`) places `leaseRentNight` → `propertyTaxNight` → `interestAccrualNight` → `settlementSweepsNight` → `covenantsNight` deterministically. No runtime probe was run.

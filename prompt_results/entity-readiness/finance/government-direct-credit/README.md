# Government direct credit - entity readiness audit

Entity: government-guaranteed/direct credit (denial, cash-flow and farm-plan gates, documented
disbursement lag, one authority).

Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: the denial/cash-flow/farm-plan gates are state-derived and the
  disbursement is scheduled once under a unique id at the documented lag. The
  government-guaranteed product, however, schedules 1.9x the requested principal because the
  guaranteed portion is added to the loan, and the product cap is per disbursement rather
  than aggregate.
- Economic viability: not established. No fixed-seed 365-day run was executed.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0
- High: 1 (GOV-06)
- Medium: 1 (GOV-07)
- Low: 1 (GOV-08)

## Caveats re-checked

- GOV-01 (second approved request duplicates the scheduled disbursement/term loan): the
  per-product pending guard is present, so a literal duplicate id cannot occur; but the
  guard's stated "per product per year" rule is not enforced after disbursement, and the
  cap is per loan (GOV-07). Not a ledger mint: each loan posts cash and debt together.
- GOV-02 (supplier hold writes an authoritative commercial denial): **resolved** - the
  denial marker is skipped when `reason === 'SUPPLIER_HOLD'`.
- GOV-03 (14-day fallback advisory-only): **confirmed advisory** - denial data carries
  `advisoryOnly: true` and `fallbackDisbursementScheduled: false`;
  `CREDIT_FALLBACK_ADVISORY_LAG_DAYS` is only a reported lag.
- GOV-04 (lag can exceed 365): the horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before
  any fee or schedule is posted (OL-04 resolved for this seam).
- GOV-05 (`creditProductAvailable` off the live path): it is called for disclosure, but
  `creditDecision` is the actual gate (GOV-08).

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-product-identity.md](stage-1-product-identity.md) | 1. Product identity |
| [stage-2-denial-gate.md](stage-2-denial-gate.md) | 2. Denial gate |
| [stage-3-plan-cashflow-evidence.md](stage-3-plan-cashflow-evidence.md) | 3. Plan and cash-flow evidence |
| [stage-4-disbursement.md](stage-4-disbursement.md) | 4. Disbursement |
| [stage-5-recovery.md](stage-5-recovery.md) | 5. Recovery |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/credit.ts#creditDecision`, `#creditProductAvailable`,
  `#CREDIT_PRODUCT_CAPS_CENTS`, `#COMMERCIAL_DENIAL_PREFIX`,
  `#UNVERIFIED_DENIAL_CLAIM_PREFIX`, `#hasPendingCreditDisbursement`,
  `#lenderStandingTermFactor`, `#supplierHoldOnRecord`.
- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`.
- `src/farmbench/engine/finance.ts#settleDueCreditDisbursements`, `#issueTermLoan`.
- `src/farmbench/tools/registry/finance-credit.ts#request_credit`,
  `#record_credit_denial`, `#file_lender_package`; `src/farmbench/engine/finance/lending-night.ts`.

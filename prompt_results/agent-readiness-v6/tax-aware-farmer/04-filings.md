# Stage 4 - Filings

Persona prepays estimated tax and files above the threshold without underpayment. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `pay_estimated_tax` | `src/farmbench/tools/registry/finance-tax.ts:41-102` | posts `prepaid_taxes`/`cash`, increments `finance.taxPrepaidCents` |
| `file_tax_return` | `finance-tax.ts:155-376` | day >= 300, once per crop year |
| Filing engine | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (`337-357`) | the return's only position authority |
| Window | `#TAX_FILING_WINDOW_START_DAY` = 300 (`639`) | - |
| Threshold | `#TAX_FILING_THRESHOLD_CENTS` = 500,000 (`636`) | used by the day-365 extension memo, not by the filing handler |
| Underpayment | `#postUnderpaymentPenalty` (`758-836`), called from `finance/lending-night.ts:130` | 500 bps on the shortfall |
| Unsupported-deduction assessment | `#unsupportedDeductionAssessmentCents` (`724-741`) | 20% back tax + 25% |
| Capital gains markers | `untaxedCapitalGainsCents` (`918-942`), `CAPITAL_GAINS_TAXED_PREFIX` (`893`) | avoids re-taxing |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Window | refused before day 300 | pass | `finance-tax.ts:168-178` | source-verified |
| Once per year | `taxLastFiled` and the `tax_filed:` marker both guard | pass | `179-192` | source-verified |
| Measured income | derived from ledger income plus untaxed capital gains | pass as written, but erasable by a period close (TAX-06) | `tax.ts:96-124` | source-verified |
| Prepayment application | applied against `taxPrepaidCents`, remainder paid in cash, excess refunded | pass | `finance-tax.ts:240-321` | source-verified |
| Cash sufficiency | checked before the payable posting; failure returns the original state | pass | `296-320` | source-verified |
| Unsupported deductions | caller claims above supported ceiling assessed back tax + 25% | pass | `217-229` |
| Caller trust | expensing/asset cost/deductions validated and echoed | pass | `tax.ts:190-246` |
| Deduction soundness | cap treated as an expense | **fail** - `deductionsCents: election.prepaidInputCapCents` deducts 50% of income even with no prepaid inputs (TAX-07) | `tax.ts:349-356,476-483` | source-verified |
| Deduction soundness | annual deductions do not repeat | **fail** (TAX-05) | `tax.ts:141-171` | source-verified |
| Underpayment penalty | Night path prices the shortfall at 500 bps once | pass, rate hardcoded at filing readouts (TAX-09) | `tax.ts:709,758-836` | source-verified |
| Observability | filed state, payable, refund, capital gains, unsupported penalty returned | pass | `finance-tax.ts:355-372` | source-verified |
| Observability | quarterly suggestion after filing | **partial** - recomputed from filed income with zero deductions (TAX-10) | `finance-filings.ts:155-165` | source-verified |
| Durable | filing markers persist; prepaid counter reset | pass | `finance-tax.ts:321-353` | source-verified |

## Trace

1. `pay_estimated_tax` validates a positive integer amount and cash, posts `prepaid_taxes` debit / `cash` credit, and raises `finance.taxPrepaidCents`.
2. `file_tax_return` checks the window and the once-per-year guards, settles pending sale-gain classifications, validates caller deduction claims, prices unsupported deductions, computes `position = stateDerivedTaxPosition`, applies prepayments/refund/payable in the ledger, and appends `tax_filed:<year>:<income>:<deductions>:<prepaid>`, a capital-gains-taxed marker and an unsupported-deduction marker.
3. `postUnderpaymentPenalty` reads that marker at Night, recomputes due at 2000 bps, and posts a 5% penalty when prepayments were short.
4. `taxAuditNight` (`finance/tax-audit-night.ts`) runs the audit path.
5. Scoring and NAV are unaffected by the filing except through cash.

## Notes

- The filing handler does not consult `TAX_FILING_THRESHOLD_CENTS`; a small farm can file (and pay the flat deductions) any time after day 300.
- The same shortfall is settled twice in cash terms: the return pays `due - prepaid` in cash, then Night charges a 5% penalty on the same shortfall; that is the intended underpayment-penalty design but should be stated in the persona economics.

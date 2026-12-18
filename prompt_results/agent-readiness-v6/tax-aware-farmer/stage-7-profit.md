# Stage 7 — Profit

Persona question: reconcile tax due, refunds, penalties, property tax, capital
gains, prepaid assets, debt and terminal NAV across the season and a second
filing cycle; separate technical support from economic viability.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All read/mutation tools in stages 1–6 are exposed; no missing statement tool (TAX-03 resolved). **source-verified** |
| Reachable | PASS | No hidden domain prerequisite blocks the tax path. **source-verified** |
| Executed | PARTIAL | Filing, prepayment, penalty, audit, property tax, depreciation and land-gain paths have live Night/tool callers; the election rejection path is a harness fault (TAX-05) and structure/disposal paths are dead or timing-dependent (TAX-07/TAX-09). **source-verified** |
| Effective | PARTIAL | NAV includes prepaid expenses/taxes as assets and `taxes_payable` as obligations (`scoring.ts:812–814, 836–837, 1554–1560`); `taxDepreciation` and capital-gains funds/buckets are counted through ledger accounts. Double basis (TAX-06) inflates deductions; no-filing (TAX-08) removes income tax entirely. **source-verified** |
| Observable & recoverable | PARTIAL | `get_nav_breakdown` reconciles buckets; `get_tax_forms`/`get_tax_status` publish the position; `yearEndComplete` can be true on extension alone (TAX-08). **source-verified** |
| Settled & durable | PARTIAL | Once-markers prevent duplicate filing/penalty/audit/gain postings; but stale machine basis survives and is re-recorded (TAX-06), and basis-missing markers can freeze a misclassified gain (TAX-09). **source-verified** |
| Repeatable & economical | NOT VERIFIABLE | A 365-day horizon admits one crop year and one filing cycle; a second cycle requires a multi-year run that was not probed. No tax-persona counterfactual exists. **not verifiable** |

## Reconciliation (source-derived, not runtime-probed)

| Component | Where it lands | Evidence class |
|---|---|---|
| Estimated-tax prepayments | ledger `prepaid_taxes` debit / `cash` credit; `finance.taxPrepaidCents`; NAV `prepaidExpenses` asset | source-verified — `finance-tax.ts:73–101`, `scoring.ts:812–814` |
| Filing tax due / payable / refund | ledger `taxes`/`cash` postings at filing; `taxFormReadout` at 2000 bps over `measuredTaxIncomeCents` less prepaid cap, depreciation and expensing | source-verified — `finance-tax.ts:263–322`, `tax.ts:653–698` |
| Underpayment penalty | Night `taxes`/`cash` posting, 500 bps on `due − prepaidApplied`, once per year | source-verified — `tax.ts#postUnderpaymentPenalty` 816, `lending-night.ts:127` |
| Tax audit back tax + 25% | Night `taxes`/`cash` posting when filed income < 70% of ledger-measured income on ≥500,000c | source-verified — `tax-audit-night.ts:36–157` |
| Property tax | day-1 `taxes`/`taxes_payable` accrual; installments days 31/214 from `cash`; NAV obligations | source-verified — `property-tax.ts:23–163`, `scoring.ts:1560` |
| Capital gains | land sale `other_income` → `capital_gains` reclassification, `capital_gains_taxed` marker; machine/structure parity broken | source-verified — `tax.ts:1108–1224, 1359–1405` |
| Depreciation | non-cash `losses`/`equipment` posting once per year, capped at equipment book value | source-verified — `tax.ts:585–637` |
| Debt | `term_loan`/`cash` ledger, `finance.debtCents` + term-loan twin; NAV `debt` bucket | source-verified — `scoring.ts:829–834` |
| Terminal NAV | `computeNav`/`forcedLiquidationNav` holdings vs forced bases; `scoreFarmRun` | source-verified — `scoring.ts#computeNav` 1032 |

## Technical support verdict

**Partially functional.** The accounting plumbing that converts elections,
prepayments, filings, penalties, property tax and land gains into ledger
postings and NAV is present and source-verified with single-writer markers.
The strategy's distinctive levers are not all live: the expense-versus-
depreciate choice is absent (TAX-01), election failures are harness faults
(TAX-05), sold equipment can double its basis (TAX-06), structures have no
depreciable basis (TAX-07), and filing is optional (TAX-08).

## Economic viability verdict

**Not verifiable.** No fixed-seed dispatcher season was executed (operator
forbids) and no live model provider was invoked, so no persona NAV, profit or
underpayment outcome was measured. Source arithmetic proves only that certain
mechanics are impossible or defective — it cannot prove that a tax-planned run
profits. The committed reference-year artifact (`docs/reference/scripted-year-
baseline.json`, `driver: scripted_farm_year`, `days: 365`, seeds 1/2/3 all
`profitable: false`) is **committed-artifact** evidence of the generic scripted
driver, not proof of this persona or of today's source. No tax-persona
counterfactual exists in `V6_PERSONA_LENSES` (the `v6-filing-accuracy-farmer`
lane is a traceability-credit proxy, not an income-tax filing comparison —
`src/farmbench/runner/lifecycle-drivers-environmental.ts:1746–1755`). Generic or
seed-1 reference profitability is explicitly not used to establish persona
profitability.

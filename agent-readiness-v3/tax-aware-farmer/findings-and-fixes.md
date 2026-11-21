# Findings and fixes — tax-aware farmer (v3)

Severity-ranked from the seed-1 probes and source trace. All findings are **NEW** for this scenario (no v1/v2 folder exists). One cross-persona design gap is marked **still-open**. No prior per-scenario finding can be marked FIXED.

## TAX-1 — Critical — NEW — Calibrated tax elections are dead code

`CALIBRATED_TAX` and every election helper — `section179DeductionCents` (`src/farmbench/engine/calibrated-finance.ts:333`), `bonusDepreciationPct` (`:343`), `macrsLifeYears` (`:352`), `prepaidInputCapCents` (`:359`), `isQualifiedFarmer` (`:369`), `agAssessmentCentsPerAcre` (`:384`) — have zero production callers. A whole-tree search over `src/` returns only their definitions. `lat.md/finance.md#Credit and debt` advertises them as the simplified election model, but no tool, Night pass, or engine system invokes them.

Fix: wire them into `file_tax_return` (`src/farmbench/tools/registry/finance.ts:437`) and a new persisted `TaxElectionState` seam: default `expensingLimitCents` from `section179DeductionCents(eligibleSpend)`, derive depreciation from `macrsLifeYears`/`bonusDepreciationPct`, apply `prepaidInputCapCents` to deductible inputs, and use `agAssessmentCentsPerAcre` in `applyPropertyTax` (`src/farmbench/engine/property-tax.ts:7`). Add a test asserting no production path can bypass them.

## TAX-2 — Critical — NEW — Filings trust caller-asserted income, deductions and expensing

`file_tax_return` reads `incomeCents`, `deductionsCents`, `assetCostCents`, `usefulLifeYears`, `expensingEligibleCents`, `expensingLimitCents` from tool args (`finance.ts:445-454`) and computes the return from them (`:477-507`). There is no basis check, no cap, and no state tie. Probe: a farm with no new purchases filed $20M expensing and $714k depreciation, producing `taxDueCents: 0` with no penalty or audit after a full year. The election is a free-form assertion, so the persona's edge is gameable and discipline is punished.

Fix: derive income/deductions from `buildFinancialReport` plus the recorded election/basis seam; reject `expensingLimitCents` above `section179CapCents`; add a `TaxAssetBasis` record and require filed deductions to match it; add negative tests for phantom expensing.

## TAX-3 — High — NEW — `get_tax_status` and `get_tax_forms` are calculators, not readouts

`get_tax_status` (`src/farmbench/tools/registry/observe.ts:1395-1421`) computes only from `incomeCents`/`deductionsCents`/`rateBps` arguments and returns zeros on a default call. `get_tax_forms` (`src/farmbench/tools/registry/finance-filings.ts:80-193`) is caller-driven except for `prepaidCents` and filed/extension flags. On the same nominal income two tools disagreed by 6,000,000c of taxable income because one included caller-supplied elections.

Fix: make both state-derived (ledger report + tax seam), keep caller figures only under an explicit `projection: true` preview; expose the same computed values from both.

## TAX-4 — High — NEW — Tax position and tax deadlines never surface in observation

`Observation` (`src/farmbench/engine/observe.ts:440-588`) has no tax slice. `namedDeadlines` (`:1608-1770`) covers contracts, insurance, certifications, leases and compliance filings, but no estimated-tax day (90/180/270/360) or filing deadline. Quarterly `ESTIMATED_TAX_PAYMENT_DUE` notices have no amount and no enabling tool (`src/farmbench/engine/finance/compliance-night.ts:136-150`). No tax lever exists in `profit-opportunities.ts`.

Fix: add `Observation.tax` with measured income, prepaid, filing state, accrual and dues; extend `namedDeadlines`; add amounts and `enablingTool` to the notices; add a tax lever to `get_profit_levers`.

## TAX-5 — High — NEW — No election on purchases and no depreciation accounting

`buy_machine` (`src/farmbench/tools/registry/machinery.ts:226-429`) stores `purchaseCostCents` but accepts no election and posts no depreciation. `CHART_OF_ACCOUNTS` (`src/farmbench/engine/ledger.ts:55-108`) has no depreciation/accumulated-depreciation account; `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:53`) has no depreciation pass; `depreciationScheduleCents` is called only by `get_tax_forms`. `buyMachine`/`sellMachine` engine helpers are explicitly `@intentional-unwired` and mutate cash directly (`src/farmbench/engine/equipment-acquisition.ts:1-43`).

Fix: add election args and a basis seam to purchase tools; add the two accounts and a Night depreciation pass; post sale gain/loss against net book value; remove or fix the unwired helpers.

## TAX-6 — Medium — NEW — Documented tax helpers are unwired / inconsistent

`cashBasisTaxableIncome`, `prepaidTaxCents`, `propertyTaxLiabilityCents`, `deferIncome` (`src/farmbench/engine/tax.ts:34,48,222,340`) have zero callers. Live property tax uses a hardcoded 3,750c/acre (`property-tax.ts:7`) while the calibrated band is 3,200–4,200c (`calibrated-finance.ts:324-325,384-389`).

Fix: make the live paths call these helpers with the calibrated defaults; delete helpers that remain intentionally unused.

## TAX-7 — Medium — NEW — Filing is unwindowed and repeatable

`file_tax_return` is only phase-gated (`finance.ts:439`). A day-1 filing succeeded and a second, different filing the same day succeeded, overwrote `taxLastFiled`, and posted another payment. `TAX_FILING_THRESHOLD_CENTS` (`tax.ts:168`) gates only the extension memo.

Fix: gate to the close window (day ≥ 300), reject duplicate year filings with `ALREADY_FILED`, and apply the threshold consistently.

## TAX-8 — Medium — NEW — Penalty/audit police gross income only

`postUnderpaymentPenalty` (`tax.ts:259-337`) recomputes due from the filed `income:deductions` string; `taxAuditNight` (`src/farmbench/engine/finance/tax-audit-night.ts:52`) flags only `filed.incomeCents < measuredCents * 0.7`. Neither checks deductions or basis, so honest filers pay a 5% shortfall penalty (verified 99,995c) while phantom filers pay nothing.

Fix: validate deductions against the basis seam; treat unsupported amounts as audit adjustments at 2000 bps plus the 25% penalty.

## TAX-9 — Medium — NEW — Capital gains are ordinary income and basis is caller-supplied

`sell_land` credits gain to `other_income` and accepts `costBasisCents`/`salePriceCents` from arguments (`src/farmbench/tools/registry/leases.ts:332-389`); `sell_machine` does the same for machines (`machinery.ts:465-507`). No capital-gains account, rate, or link to the return.

Fix: persist acquisition basis at purchase, compute gains from stored basis, post to a `capital_gains` account with a published rate, and feed it into the filing base automatically.

## TAX-10 — Medium — NEW — No period close, trial balance, or balance-sheet tool

`closePeriod` (`ledger.ts:329`) and `trialBalanceCents` (`:251`) have no callers; `buildBalanceSheetReport`/`buildCashFlowReport` (`financial-report.ts:253,268`) are not exposed by any tool; `get_financial_report` returns P&L only. The return is not derived from the same postings as the statements.

Fix: call `closePeriod` at the day-365 Night sweep; add `close_period`, `get_balance_sheet`, `get_cash_flow_statement` tools; drive filings from `buildFinancialReport`.

## TAX-11 — High (design) — still-open — No profitability floor

Seed-1 no-op P&L was -5,407,987c (~-$54k); the reference baseline is in the same range. This is the cross-persona external-data/product gap recorded in `lat.md/agent-readiness.md#Final remediation pass`. Tax cannot create income, so the narrow strategy cannot turn a losing year profitable.

Fix (out of scope for a local code change): calibrate fixed costs and yields with external economic data; then add a tax-efficiency diagnostic and a paired-seed regression as described in stage-7-profit.md.

## TAX-12 — Low — NEW — No tax enabling tools or opportunities

Quarterly tax notices carry no amount or `enablingTool` (`compliance-night.ts:136`), and `profit-opportunities.ts` has no tax entry. An agent has no guided path from "tax due" to `pay_estimated_tax`/`file_tax_return`.

Fix: add amounts + `enablingTool` to notices and a tax lever to `get_profit_levers`.

## What is verified working (not findings)

- `pay_estimated_tax`, `file_tax_return`, `postUnderpaymentPenalty`, `postYearEndTaxExtension`, `taxAuditNight`, `applyPropertyTax`, `buy_land`/`sell_land`, `buy_machine`/`sell_machine`, and `get_financial_report` all mutate real state or return posting-derived data on seed 1.
- Full 365-day runs keep invariants passing and the ledger balanced (1460 ticks).
- Property tax accrues and pays two installments with real ledger entries and payable-wall visibility.
- The 5% underpayment penalty and 25% audit assessment post real cash when triggered.

# Findings and fixes — tax-aware farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 fixes were consulted and re-verified. Status is v4 status. Runtime limit: source- and regression-test-verified; no new fixed-seed probe was run.

Severity: **Critical** = strategy gameable/non-functional; **High** = blocks or misleads the planner; **Medium** = dead/uncalibrated/inconsistent; **Low** = discoverability. Status: **FIXED** = verified closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none here.

---

## TAX-1 — Critical — FIXED — Calibrated elections are wired

**Current evidence.** `src/farmbench/engine/tax.ts:2-10` imports `agAssessmentCentsPerAcre`, `bonusDepreciationPct`, `CALIBRATED_TAX`, `isQualifiedFarmer`, `macrsLifeYears`, `prepaidInputCapCents`, `section179DeductionCents`. `taxElectionState` (`:82-112`) calls every one of them to build a `TaxElectionState` from recorded purchase basis. The shipped regression `tests/unit/engine/v3-finance-wiring.test.ts:171-197` covers calibrated expensing and ag assessment. **Fix:** none. **Residual (see TAX-5):** no production purchase path writes the basis seam.

## TAX-2 — Critical — FIXED — Filings no longer trust caller figures

**Current evidence.** `validateTaxElection` (`engine/tax.ts:127-157`) clamps expensing to the §179 cap and reports `BASIS_NOT_RECORDED`/`ignoredArgs`; `stateDerivedTaxPosition` (`:160-178`) builds the return from ledger-measured income. `file_tax_return` (`tools/registry/finance.ts:445-562`) ignores caller income/deductions and returns `violations`/`ignoredArgs`. Verified by `tests/unit/engine/v3-crossfile-impl.test.ts:135-163`. **Fix:** none.

## TAX-3 — High — FIXED — Readouts are state-derived

**Current evidence.** `get_tax_status` calls `stateDerivedTaxPosition` (`tools/registry/observe.ts:1398-1410`); `get_tax_forms` calls `validateTaxElection` + `stateDerivedTaxPosition` (`tools/registry/finance-filings.ts:115-125`) and still publishes a depreciation schedule via `depreciationScheduleCents` (`:132-171`). **Fix:** none.

## TAX-4 — High — FIXED — Tax position and deadlines surface in observation

**Current evidence.** `buildObservation` publishes `observation.tax` and named deadlines of kind `estimated_tax_payment` (enabling tool `pay_estimated_tax`) and `tax_return`; asserted by `tests/unit/engine/v3-crossfile-notes.test.ts:190-207`. **Fix:** none.

## TAX-5 — High — still-open (partial) — No basis producer or depreciation accounting

**Current evidence.** Depreciation/expensing now flow into the tax position (`engine/tax.ts:93-108`), but `taxBasisKey` has no production caller — it is listed in `scripts/unused-exports-baseline.json:184` — so `recordedPurchaseBasisCents` (`:44-54`) is zero in a real run unless state is injected. `CHART_OF_ACCOUNTS` (`engine/ledger.ts:55-108`) still has no depreciation/accumulated-depreciation account and `advanceFinancialLifecycles` has no depreciation pass. **Exact fix:** call `taxBasisKey` from `buy_machine`/`buy_land` purchase handlers; add the two accounts and a Night depreciation pass; post sale gain/loss against net book value.

## TAX-6 — Medium — FIXED (partial) — Property tax calibrated; pure helpers remain

**Current evidence.** `PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR` equals `agAssessmentCentsPerAcre()` (`engine/property-tax.ts`, asserted at `tests/unit/engine/v3-crossfile-impl2.test.ts:166-170`). `cashBasisTaxableIncome`, `prepaidTaxCents` and `deferIncome` remain pure helpers in `engine/tax.ts:207-230,515-522`. **Exact fix:** wire the remaining helpers into the live filing path or delete them from the public surface.

## TAX-7 — Medium — still-open — Filing unwindowed and repeatable

**Current evidence.** `file_tax_return` is phase-gated only (`tools/registry/finance.ts:448`) and overwrites `taxLastFiled` (`:535-539`) with no day≥300 window or `ALREADY_FILED` guard; the `ALREADY_FILED` at `:1233` belongs to the acreage-report tool. **Exact fix:** gate to the close window and reject a second filing for the same year with `ALREADY_FILED`.

## TAX-8 — Medium — still-open — Penalty/audit police gross income only

**Current evidence.** `postUnderpaymentPenalty` re-derives due from the filed income/deductions string (`engine/tax.ts:450-468`); `taxAuditNight` flags only `filed.incomeCents < measuredCents * 0.7` (`engine/finance/tax-audit-night.ts:55`). Deductions/basis are not audited. **Exact fix:** validate filed deductions against `validateTaxElection` and assess unsupported amounts at 2000 bps + 25%.

## TAX-9 — Medium — still-open (partial) — Gains basis improved, treatment absent

**Current evidence.** `sell_land` now uses engine-quoted price and recorded parcel basis and ignores caller `salePriceCents`/`costBasisCents` (`tools/registry/leases.ts:320,427-500`). The gain is still credited to `other_income`; there is no `capital_gains` account or rate (`engine/ledger.ts:55-108`). **Exact fix:** persist acquisition basis, post to a capital-gains account with a published rate, and feed it into the filing base.

## TAX-10 — Medium — still-open — No period close or balance-sheet tool

**Current evidence.** `closePeriod` (`engine/ledger.ts:338`) and `trialBalanceCents` (`:260`) still have no callers; `buildBalanceSheetReport` (`engine/financial-report.ts:253`) is called only by `engine/farm-plan.ts:188`, not exposed as a tool. **Exact fix:** call `closePeriod` at the day-365 Night sweep; add `close_period`, `get_balance_sheet`, `get_cash_flow_statement` tools; drive filings from `buildFinancialReport`.

## TAX-11 — High (design) — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` records seed 1 at −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag and fails closed both ways when a published flag disagrees with recomputed profit. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable and no tax-efficiency band exists. **Fix:** none local; calibrate fixed costs/yields from external data before asserting a higher floor.

## TAX-12 — Low — still-open (partial) — Tax enabling tools

**Current evidence.** Tax deadlines now carry `enablingTool: 'pay_estimated_tax'` (TAX-4), but `engine/profit-opportunities.ts` has no tax lever. **Exact fix:** add a bounded tax lever to `get_profit_levers` naming `pay_estimated_tax`/`file_tax_return`.

---

## v3 findings now closed by applied fixes

- **TAX-1** (Critical) — all calibrated election helpers wired through `taxElectionState`.
- **TAX-2** (Critical) — state-derived filing with basis validation and violation reporting.
- **TAX-3**, **TAX-4** (High) — state-derived reads and observation tax slice/deadlines.
- **TAX-6** (Medium, mostly) — calibrated property-tax assessment.
- Partial: **TAX-11** (High design) — publication half only: published flags verified bidirectionally, but seed 1 remains unprofitable and no tax band exists.
- Partial closures: **TAX-5** (position-derived depreciation but no basis producer/pass), **TAX-9** (engine basis but no capital-gains treatment), **TAX-12** (deadlines but no lever).

## Re-scan after the later landed change set

Re-checked all still-open findings against the subsequent commit. **No additional finding was demonstrably closed:** `closePeriod` (`engine/ledger.ts:338`) and `trialBalanceCents` (`:260`) still have no callers and no balance-sheet tool is registered (TAX-10 open); `taxBasisKey` is still listed in `scripts/unused-exports-baseline.json:184` (TAX-5 open); `file_tax_return` remains phase-gated only (`tools/registry/finance.ts:448`) with no duplicate-year guard (TAX-7 open); and the audit still compares filed gross income only (`engine/finance/tax-audit-night.ts:55`, TAX-8 open). The landed finance/labor changes touch separate seams. New caveat: TAX-11 is PARTIAL, not FIXED — publication is truthful but seed 1 is unprofitable.

## Recommended fix order

1. TAX-5 — make purchase tools record basis so elections have a real input.
2. TAX-7/TAX-8 — close filing-window and deduction-audit gameability.
3. TAX-10 — period close and statements.
4. TAX-9/TAX-6/TAX-12 residuals; preserve all FIXED paths with their v3 regressions.

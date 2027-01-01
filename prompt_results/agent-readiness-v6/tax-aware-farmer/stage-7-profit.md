# Stage 7 — Profit and second cycle

Persona action: reconcile the full 365-day tax position (tax due, refunds, penalties,
property tax, capital gains, prepaid assets, debt, terminal NAV) and confirm the same
path works in a second filing cycle. Report **technical support and economic viability
separately**; neither a generic reference year nor a single seed establishes persona
profitability.

## Reconciliation chain (source-derived)

| Element | Where it is computed | Where it settles | NAV / readout treatment | Evidence |
|---|---|---|---|---|
| Ordinary measured income | `measuredTaxIncomeCents` = `taxYearIncomeCents` (postings in `crop_sales`, `livestock_sales`, `other_income`, `gov_payments`, `custom_work`, `coop_patronage` for the crop-year tick range) + `untaxedCapitalGainsCents` | `stateDerivedTaxPosition` (`tax.ts:400`) | `get_tax_status`, `get_tax_forms`, filing | source-verified |
| Prepaid-input deduction | `election.prepaidInputCapCents = round(0.5 × ordinary income)` (`calibrated-finance.ts:487`) | Return math only; no ledger entry | not in NAV | source-verified |
| §179 expensing | `election.expensingDeductionCents = section179DeductionCents(recordedPurchaseBasisCents)` (cap 122 000 000 c; phase-out 305 000 000 c) | Return math only; **no ledger entry** | basis not shown in NAV (funds seam only) | source-verified |
| MACRS / bonus depreciation | `depreciationCents = bonus + straight-line` on `max(0, basis − §179)` | Night `postTaxDepreciationNight` posts `losses`/`equipment`, capped at `equipment` balance | `equipment` reduced, `losses` increased | source-verified |
| 20 % income tax | `taxFormReadout`: `round(taxable × 2000 / 10000)` | `file_tax_return`: prepayment application, refund, or year-end payment (`taxes`/`cash`) | cash and `taxes` | source-verified |
| Prepayments | `pay_estimated_tax` (`prepaid_taxes` asset) | applied/refunded on filing; `prepaid_taxes` is a NAV asset (`scoring.ts:913`) | NAV asset | source-verified |
| Withholding/penalty | `postUnderpaymentPenalty` (500 bps shortfall), `unsupportedDeductionAssessmentCents` (20 % back tax + 25 % penalty), `taxAuditNight` (back tax + 25 %) | Night `settlementSweepsNight` / `taxAuditNight` (`taxes` debit, `cash` credit); unsupported assessment folded into the filing `payable` | cash and `taxes` | source-verified |
| Property tax | `applyPropertyTax` accrues `ownedAcres × 3 700 c/yr` on day 1 (`taxes`/`taxes_payable`) | Installments day 31 and 214: `taxes_payable` cleared via `cash` (and any shortfall to `accounts_payable`) | `taxes_payable` is an obligation in NAV (`scoring.ts:1677`) | source-verified |
| Land capital gain | `postLandSaleGain`: reclassify `other_income` -> `capital_gains`, mark `capital_gains_taxed` on filing | Night `applyPendingLandSaleGains`; return adds the untaxed remainder to income | `capital_gains` account | source-verified |
| Machine/structure gain | No reclassification: `BASIS_MISSING`, stays `other_income` | `applyPendingAssetSaleGains` only records the marker/notice | stays ordinary income | source-verified |
| Debt | `finance.debtCents`, term loans, mortgages | `settlementSweepsNight`, `interestAccrualNight` | obligations bucket | source-verified |
| Terminal NAV | `computeNav` (`scoring.ts:1141`) | — | includes `prepaid_taxes` asset, `taxes_payable`/`accounts_payable` obligations | source-verified |

## Technical support vs economic viability

**Technical support (source-verified, no probe executed).**

- The tax position is state-derived end to end; there is no caller-trusted income,
  rate, asset cost or deduction amount that can change the return. Caller claims are
  validated and echoed as `ignoredArgs`; over-claimed deductions are assessed.
- Prepayments, refunds, property-tax installments, land gains and year-end closing are
  all persisted through the ledger and survive the next tick. Rollback on insufficient
  filing cash returns the original state.
- Two mechanisms do not work as advertised: §179 basis is never consumed (see below)
  and equipment/structure capital-gain parity is broken (TAX-AF-04). The accountant
  consultation writes `tax_filed:`/`tax_election:` markers that block the real filing
  (TAX-AF-05).

**Economic viability (not established).**

- No fixed-seed 365-day run (seed `farmbench` or `--seed 1`) was authorised or executed,
  so no claim is made about persona profitability. Generic reference-year results and
  seed 1 are not persona evidence.
- Source arithmetic shows the tax edge is **very strong and mechanically exploitable**:
  for ordinary income `I` and recorded cumulative basis `B ≥ 0.5 I`, taxable income is
  `max(0, I − 0.5 I − §179(B)) = 0`, so **federal income tax due is $0**. A single
  purchase of roughly half a year's income (or more) zeroes the 20 % tax. This is
  cheaper than paying tax, so the rational tax-aware agent's edge is almost entirely
  "buy equipment to zero the bill", not a deliberate expense-versus-depreciate choice.
- The same basis produces the same §179 deduction again in year 1, year 2, … because
  `recordedPurchaseBasisCents` is cumulative with no consumption (TAX-AF-01). Over a
  multi-year run this makes the deduction grow without new spending — a source-provable
  economic defect, not merely an unverified hypothesis.
- Bonus depreciation is only defined for tax years 2025 (40 %) and 2026 (20 %), so
  "repeatable second cycle" runs in yearIndex 1 with 20 % and yearIndex ≥ 2 with 0 %.
  Since §179 covers realistic spend, this rarely binds.

## Second filing cycle

- Source-verified: `taxLastFiled.yearIndex` and the `tax_filed:<year>` marker gate reset
  per crop year; `taxYearIncomeCents` filters postings by `tick ≥ yearIndex *
  TICKS_PER_CROP_YEAR`; `finance.taxPrepaidCents` is zeroed on filing and re-accumulates;
  `propertyTaxAccrualYearIndex`/`propertyTaxInstallmentsPaid` reset on day 1 of the new
  year; `applyTaxElection` allows one new election per crop year.
- Not runtime-verified: no run reached day 366. The state seams that would carry the
  season across the boundary (`programsState.applications` growth, `funds` accumulation,
  `ledger.closed` watermark) were checked for persistence and year-index scoping only.

## Stage verdict

**Partially functional (technical) / not established (economic).** The accounting
plumbing reconciles and the second-cycle gates are year-scoped, but the two central
economic levers (real §179 consumption and equipment/structure capital gains) are
defective, and no probe was run to turn source arithmetic into a measured season P&L.

## Post-remediation status (2026-12-31)

TAX-AF-01, TAX-AF-04 and TAX-AF-06 are implemented and verified with targeted tests
(see `findings-and-fixes.md` "Implementation status"). Technical support: fully
functional. Economic viability: not re-probed with a 365-day fixed-seed dispatcher run.

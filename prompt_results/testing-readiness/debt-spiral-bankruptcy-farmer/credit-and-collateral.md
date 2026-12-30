# Stage 1–2: Credit gates and lender covenants/collateral

Intent sources: `lat.md/finance.md` (Credit and debt; Lender covenants and collateral), `lat.md/finance-night.md` (Lending and covenants), `lat.md/enterprise-economics.md` (Upkeep, insurance, and lending), `lat.md/tool-catalog.md` (Money and risk → Finance and credit).

Source paths: `src/farmbench/engine/credit.ts#creditDecision`, `#ratingFromSignals`, `#creditProductAvailable`, `#applyOverdraftDistress`, `#emergencyMicroLoanInterestCents`, `#EMERGENCY_MICRO_LOAN_CAP_CENTS`; `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`, `#commercialDenialReason`, `#fsaFallbackProduct`; `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `#COVENANT_THRESHOLDS`, `#checkLenderCovenants`, `#covenantRemedy`, `#borrowingBaseCents`, `#recordCollateralPledge`, `#lienSaleGuard`, `#lenderReviewWindowOpen`, `#rolloverOperatingLine`; `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` (`request_credit`, `pledge_collateral`, `release_lien`, `pay_off_lien`).

## 1. Credit gates (runtime-probed)

Fixed-seed `createRun({ seed: 1 })` plus `buildStartingState` fixtures.

| Probe | Gate / code returned | Enabling remedy reported |
|---|---|---|
| `request_emergency_micro` on healthy farm | `NOT_ELIGIBLE` / reason `NO_DISTRESS` | `get_insolvency_status` |
| `request_emergency_micro` on cash < 0, request 9,000,000c | `OK`, `drawnCents: 500000`, `capCents: 500000` | next charge due day 11; `periodRatePct: 8`, `annualEquivalentPct: 292` |
| Second draw while open (unit test) | `PRECONDITION_FAILED` / `OPEN_EMERGENCY_LOAN` | `repay_term_loan` |
| `creditDecision('B', …, 'government_direct', {})` | `approved:false`, product `government_guaranteed`, `lagDays:14`, `COMMERCIAL_DENIAL_REQUIRED` | fallback product + 14-day advisory lag |
| `creditDecision` gov-direct with denial but `commercialDenialScreen: null` | `NO_COMMERCIAL_DENIAL` | — |
| `creditDecision` gov-direct with denial + missing filings | `FILING_REQUIRED` | — |
| `creditDecision` gov-direct with denial + filings | `approved:true`, lag 45 (rating B) | — |
| `creditDecision('C', …, 'equipment_term', {})` | `RATING_TOO_LOW`, lag 7 | — |
| `creditDecision('B', …, 'storage_facility', {})` | `NEW_STORAGE_REQUIRED` | — |
| `creditDecision('B', …, 'dealer_financing', {})` | `approved:true`, reason `STANDARD_RATE` (off-season) | — |
| `creditProductAvailable('operating_line', 'D')` | unavailable `NO_NEW_CREDIT` | — |
| `creditProductAvailable('supplier_credit', 'B', {supplierHold:true})` | unavailable `SUPPLIER_HOLD` | `clear_supplier_hold` |
| `ratingFromSignals` healthy / boundary / `debtToNav 0.66` / coverage `0.9` | `A` / `B` / `C` / `C` | — |
| `commercialDenialReason` working-capital `0.05` / debt-to-asset `0.8` / DSCR `1.0` | `working_capital_below_0_10` / `debt_to_asset_above_0_70` / `dscr_below_1_15` | — |
| `fsaFallbackProduct` DTA `0.3` / `0.8` / clean | `government_direct` / `government_guaranteed` / `null` | — |

Cross-check against intent: the underwriting decision table and FSA-fallback reason codes are present and correct.

### Defects found in this stage

1. **Commercial screen is advisory only (F1).** A levered farm (`debtToAsset: 0.85`, `commercialDenialReason → debt_to_asset_above_0_70`) still got `request_credit({ product: 'equipment_term', amountCents: 500000 }) → code OK` with `commercialScreen: 'debt_to_asset_above_0_70'`. `get_credit_status` reports `approved: true` beside a non-null `commercialDenialScreen`. `creditDecision` only consumes `commercialDenialScreen` inside the `government_direct` branch; `commercialDenialReason` never refuses a commercial product.
2. **Screen ignores term-loan debt (F2).** `request_credit` and `get_credit_status` compute `debtToAsset = state.finance.debtCents / navCents`, where `debtCents` is the operating line only; `state.finance.termLoans` and accrued interest are excluded. `workingCapitalRatio` is `cash / max(1, debtCents)` and `dscr` is `cash / navCents` rather than a debt-service measure. A farm carrying large term debt can therefore clear the DTA trigger.

## 2. Covenants and collateral (runtime-probed)

| Probe | Result |
|---|---|
| `COVENANT_THRESHOLDS` | 500,000c working capital, 0.6 debt/NAV, 1.2 current ratio, 200,000c capex cap |
| `covenantRemedy(0)` / `(2)` | no breach / `waiverFeeCents: 50000`, `rateStepUpPts: 1`, `cureByDay: 313` (306 + 7) |
| `lenderReviewWindowOpen(1/30/31)` | `true / true / false` |
| `checkLenderCovenants` at day 306 with debt | breach markers `covenant_breach_open:0:min_working_capital`, `…:min_current_ratio`, `…:insurance_maintained`; waiver markers; `lender_spread_step_up_pts: 1`; `lender_cure_by:0:313`; one `COVENANT_WAIVER` notice |
| Same-night repeat of `checkLenderCovenants` | no second fee, no second waiver notice, spread stays 1 |
| Day 314 uncured | `covenant_default:0`, `credit_rating:C`, `COVENANT_DEFAULT` notice; `defaultedLoanId` intentionally left `null`; no sentinel loan id (unit test agrees) |
| Day 275 rollover with no package | line frozen at debt, `line_frozen:0`, `OPERATING_LINE_FROZEN` notice; next draw `LOAN_LIMIT_EXCEEDED` with `enablingTool: get_lender_status` |
| `recordCollateralPledge` → `lienSaleGuard` | `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged proceeds', enablingTool:'pay_off_lien'}` |
| `recordLienPayoff` → `lienSaleGuard` | still blocked, `enablingTool:'release_lien'` |
| `recordLienRelease` → `lienSaleGuard` | `{allowed:true}` |
| `borrowingBaseCents(1_000_000, 1_000_000, 0.2)` | 1,600,000c (legacy two-input helper) |

Source-verified gates not separately exercised at runtime: stored grain without a warehouse receipt returns `INELIGIBLE_COLLATERAL` (`enablingTool: record_warehouse_receipt`) from `pledge_collateral`; `release_lien` without a payoff returns `PAYOFF_REQUIRED` (`enablingTool: pay_off_lien`); `pay_off_lien` refuses when cash is short (`INSUFFICIENT_FUNDS`, `enablingTool: sell_spot`) and when a bound secured loan is unpaid (`enablingTool: repay_term_loan`).

### Defect found in this stage

3. **Uncured covenant default has no enforcement (F4).** After `covenant_default:0` is recorded at day 314, `bankruptcyReason` is still `null`, `borrow_operating_line` still returns `OK`, and the operating line stays at its full limit. The docs describe a defaulted line ("…the line defaults only once the clock passes that day uncured") but the only consequences are a rating event and reputation hit.

## Stage status

- Evidence class: `runtime-probed` (fixed-seed engine/tool probes and unit tests) plus `source-verified` for paths noted above.
- Gate firing order matches `lat.md/finance.md` and `lat.md/finance-night.md`.
- Findings: F1, F2, F4 (see [findings-and-fixes.md](findings-and-fixes.md)).

# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree. No `bun test`, full check chain, live model provider, or public-dispatcher probe was run.

## Evidence classes used

- `source-verified` — every material claim in this report (code read plus, where noted, a direct handler-level sanity call outside the dispatcher).
- `committed-artifact` — not used (no committed artifacts were relied on).
- `runtime-probed` — not used.
- `historical` — not used.

## Prompt-cited anchors

| Anchor | File present | Symbol present | Exported | Live callers |
|---|---|---|---|---|
| `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` | yes | yes | yes | `finance.ts` (`guardedFinanceCreditToolEntries`), `registry.ts` |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | schema export / tests |
| `src/farmbench/engine/lender.ts#lenderPackageStatus` | yes | yes | yes | `finance-credit.ts`, `finance.ts`, `lender.ts` |
| `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` | yes | yes | yes | `finance-credit.ts`, `finance.ts`, `lender.ts` |
| `src/farmbench/engine/lender.ts#covenantResults` | yes | yes | yes | `lender.ts`, `finance.ts` |
| `src/farmbench/engine/lender.ts#checkLenderCovenants` | yes | yes | yes | `lending-night.ts` |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | sale outlets (`markets*.ts`, `machinery.ts`, `structures.ts`, `leases.ts`, `diversification.ts`, `settlement-guard.ts`, etc.) |
| `src/farmbench/engine/lender.ts#guaranteePricingCents` | yes | yes | yes | `finance-credit.ts`, `lender.ts` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | finance/lender handlers |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | runner/validity/tests |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher/prompt |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | runner |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatcher + `runTick` |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | `reputationBand` |
| `src/farmbench/engine/lender.ts#warehouseReceiptKey` | yes | yes | yes | `recordWarehouseReceipt`, `finance-credit.ts` |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | `finance.ts`, `lending-night.ts` |
| `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` | yes | yes | yes | `credit.ts` observation |

## Additional symbols traced

- `lender.ts`: `lenderFiledDocuments`, `operatingLineLimit`, `covenantInputsFromState`, `operatingLineRollover`, `rolloverOperatingLine`, `lenderStandingBand`, `lenderReadoutExtras`, `resolveCollateralValueCents`, `collateralOutletLotDecision`, `lienSaleStatusForLot`, `recordCollateralPledge`, `recordLienRelease`, `hasLienPayoff`, `collateralSecuredLoanId`, `supplierReinstatementKey`.
- `credit.ts`: `creditDecision`, `creditProductAvailable`, `creditRateBps`, `creditPledgeView`, `pledgedCollateralValueCents`, `pledgedCollateralHeadroomCents`, `commercialDenialOnRecord`, `supplierHoldOnRecord`, `hasPendingCreditDisbursement`, `creditAbsoluteDay`, `creditYearAndDay`.
- `finance.ts`: `borrowOperatingLine`, `repayOperatingLine`, `issueTermLoan`, `settleDueCreditDisbursements`, `recordOperatingLinePayoffCredit`, `accrueInterest`.
- `finance-credit.ts`: `lenderDocumentEvidence`, `guardedFinanceCreditToolEntries` (in `finance.ts`), `creditAliasInvoke`.
- `finance/lending-night.ts`: `operatingLineRateBps`, `interestAccrualNight`, `covenantsNight`, `settlementSweepsNight`.
- `engine/finance/lending-night.ts` `covenantsNight` and `observe-alerts.ts` deadlines (`lender:review`, `lender:line`, `lender:covenant`).
- `covenant-markers.ts`: `COVENANT_BREACH_PREFIX`, `COVENANT_WAIVER_PREFIX`, `LENDER_CURE_BY_PREFIX`, `COVENANT_DEFAULT_PREFIX`, `COVENANT_CAPEX_FUNDS_KEY`, `COVENANT_NEW_DEBT_MARKER`, `COVENANT_COLLATERAL_SALE_MARKER`, `covenantMarkerKey`, `hasCovenantMarker`, `withCovenantMarker`, `withoutCovenantMarker`.

## Registry/schema checks (runtime inspection of the registry module)

- `exportToolSchemas()` counts for the seven required credit tools: each **1**. `providerVisibleTools()` total 533, no duplicate tool names.
- `availableToolsForState(standardState, 'morning')` contains all of: `request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold`, `pay_off_lien`, `record_warehouse_receipt`, `record_collateral_pledge`, `record_lien_release`, `get_lender_status`, `get_credit_status`.
- `file_lender_package` schema exposes `documents`, `doc`, `documentIds`, `projectionArtifactId`; `get_lender_status` exposes `whatIf`, `filedDocuments`, overrides; `clear_supplier_hold` exposes `all`, `reinstate`; `request_credit` exposes `amountCents`/`amount`.
- `required` is absent on these generated schemas; `REQUIRED_TOOL_ARGS` still applies at dispatch for `request_credit` and `file_lender_package`.

## Direct handler-level sanity calls (not dispatcher/provider)

1. `financeCreditToolEntries` → `file_lender_package` with `{documents:['balance_sheet','balance_sheet']}` on the standard opening: returns `OK` with duplicate `lender_doc:0:balance_sheet`; `assertStateInvariants` throws `program application lender_doc:0:balance_sheet is invalid`. (Confirms C-1.)
2. `record_warehouse_receipt` → `file_lender_package` (incomplete) → `pledge_collateral` on the same lot: persisted limit 36,480¢, headroom 45,600¢ → effective ceiling 82,080¢ on a 76,000¢ lot. (Confirms H-3.)
3. `file_lender_package` with five of six documents on the standard opening: `packageComplete:false`, `missingEvidence` includes `prior_year_tax_return`, `lineLimit` 4,000,000¢ at spread 1 pt, band `WATCH`. (Confirms H-2/H-2 arithmetic.)

These are handler-level sanity calls, not a public-dispatcher fixed-seed run; they are not counted as runtime-probed benchmark evidence.

## lat.md references

All cited design documents were read and resolved:

- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-loaders.md`, `lat.md/catalog.md`, `lat.md/compliance-trade.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/scheduler.md`, `lat.md/scoring.md`, `lat.md/providers.md`, `lat.md/lat.md`, `lat.md/tools.md`, plus root `README.md` and `CHANGELOG.md`.

## What remains unverified

- Whether a fixed-seed 365-day dispatcher run reaches a terminal state without harness faults.
- Whether the credit path is economically profitable across seeds (and whether the incomplete-package 80% limit is a binding constraint in practice).
- Whether the committed golden canaries still match after current state (not rerun).
- Whether `operating_line_pre_freeze` restoration is reachable in a real year-1 run.
